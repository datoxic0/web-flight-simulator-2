import * as THREE from 'three';

export class OSMLoader {
    constructor(coords, assets) {
        this.coords = coords;
        this.assets = assets;
        this.globalBackoff = 0; // Timestamp
    }

    async fetch(bounds) {
        if (Date.now() < this.globalBackoff) return null;

        // Reduced timeout to fail faster and prevent pending request pile-up
        const q = `
            [out:json][timeout:10];
            (
              way["building"](${bounds.minLat},${bounds.minLon},${bounds.maxLat},${bounds.maxLon});
              relation["building"](${bounds.minLat},${bounds.minLon},${bounds.maxLat},${bounds.maxLon});
              
              way["natural"="water"](${bounds.minLat},${bounds.minLon},${bounds.maxLat},${bounds.maxLon});
              way["water"](${bounds.minLat},${bounds.minLon},${bounds.maxLat},${bounds.maxLon});
              
              way["landuse"="forest"](${bounds.minLat},${bounds.minLon},${bounds.maxLat},${bounds.maxLon});
              way["natural"="wood"](${bounds.minLat},${bounds.minLon},${bounds.maxLat},${bounds.maxLon});

              way["highway"~"primary|secondary|tertiary|residential|motorway|trunk"](${bounds.minLat},${bounds.minLon},${bounds.maxLat},${bounds.maxLon});
            );
            (._;>;);
            out body;
        `;
        
        const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(q)}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s hard abort
        
        try {
            const res = await fetch(url, { signal: controller.signal });
            clearTimeout(timeoutId);
            
            if (res.status === 429 || res.status === 504) {
                // Silent backoff for congestion
                this.globalBackoff = Date.now() + 120000; // 2 minutes backoff
                return null;
            }
            
            if (!res.ok) return null;
            return await res.json();
        } catch(e) {
            // Network error, backoff briefly
            this.globalBackoff = Date.now() + 30000;
            return null;
        }
    }

    build(data, chunkCenterX, chunkCenterZ, heightProvider) {
        if (!data || !data.elements) return null;

        const nodes = new Map();
        const ways = [];
        
        // 1. Parse Nodes
        data.elements.forEach(el => {
            if (el.type === 'node') nodes.set(el.id, { lat: el.lat, lon: el.lon });
            else if (el.type === 'way') ways.push(el);
        });

        const result = {
            buildings: [],
            water: [],
            roads: [],
            markings: [],
            treeMatrices: []
        };

        // 2. Process Ways
        ways.forEach(way => {
            if (!way.nodes || way.nodes.length < 3) return; // Need at least 3 points for a shape
            
            // Resolve Coordinates relative to Chunk Center
            const points = [];
            let valid = true;
            for(let nid of way.nodes) {
                const n = nodes.get(nid);
                if (!n) { valid = false; break; }
                const px = this.coords.latLonToWorldPixel(n.lat, n.lon);
                // World coordinates
                const wx = (px.x - this.coords.worldOffsetX) * this.coords.resolution;
                const wz = (px.y - this.coords.worldOffsetZ) * this.coords.resolution;
                // Local to chunk
                points.push(new THREE.Vector2(wx - chunkCenterX, wz - chunkCenterZ));
            }

            if (!valid) return;

            // --- FEATURE CLASSIFICATION ---
            
            // BUILDINGS
            if (way.tags.building) {
                this._processBuilding(way, points, chunkCenterX, chunkCenterZ, heightProvider, result.buildings);
            } 
            // WATER
            else if (way.tags.natural === 'water' || way.tags.water) {
                this._processWater(points, chunkCenterX, chunkCenterZ, heightProvider, result.water);
            }
            // FORESTS
            else if (way.tags.landuse === 'forest' || way.tags.natural === 'wood') {
                this._processForest(points, chunkCenterX, chunkCenterZ, heightProvider, result.treeMatrices);
            }
            // ROADS
            else if (way.tags.highway) {
                this._processRoad(way, points, chunkCenterX, chunkCenterZ, heightProvider, result.roads, result.markings);
            }
        });

        // 3. Construct Meshes
        return this._createMeshes(result, chunkCenterX, chunkCenterZ);
    }

    _processBuilding(way, points, cx, cz, heightProvider, outGeos) {
        try {
            const shape = new THREE.Shape(points);
            
            // Parse Height
            let height = 10;
            if (way.tags.height) {
                height = parseFloat(way.tags.height);
            } else if (way.tags['building:levels']) {
                height = parseFloat(way.tags['building:levels']) * 3.5;
            }
            
            // Calculate Centroid for better ground alignment
            let avgX = 0, avgY = 0;
            points.forEach(p => { avgX += p.x; avgY += p.y; });
            avgX /= points.length;
            avgY /= points.length;

            // Base Height (Ground) at centroid to minimize floating/sinking on slopes
            const groundY = heightProvider(avgX + cx, avgY + cz);

            const geo = new THREE.ExtrudeGeometry(shape, { 
                depth: height, 
                bevelEnabled: false 
            });
            
            // Correct transform:
            geo.rotateX(-Math.PI / 2);
            
            geo.translate(0, groundY, 0);
            
            outGeos.push(geo);
        } catch(e) {}
    }

    _processWater(points, cx, cz, heightProvider, outGeos) {
        try {
            const shape = new THREE.Shape(points);
            const geo = new THREE.ShapeGeometry(shape);
            
            // Sample height (rivers slope, lakes don't, simplistic approach: take avg or min)
            // Water usually at min terrain height in area or slightly below "ground" reading if provider includes veg
            const p0 = points[0];
            const h = heightProvider(p0.x + cx, p0.y + cz) - 0.5; // Sink slightly
            
            geo.rotateX(Math.PI / 2); // Flat XZ
            geo.rotateX(-Math.PI);    // Fix normal?
            geo.translate(0, h, 0);
            
            outGeos.push(geo);
        } catch(e) {}
    }

    _processForest(points, cx, cz, heightProvider, outMatrices) {
        // Bounding Box
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        points.forEach(p => {
            if(p.x < minX) minX = p.x;
            if(p.x > maxX) maxX = p.x;
            if(p.y < minY) minY = p.y;
            if(p.y > maxY) maxY = p.y;
        });

        const width = maxX - minX;
        const height = maxY - minY;
        const area = width * height;
        
        // Density Reduced
        const count = Math.min(200, Math.floor(area * 0.002)); 
        const dummy = new THREE.Object3D();

        for(let i=0; i<count; i++) {
            const rx = minX + Math.random() * width;
            const ry = minY + Math.random() * height; // "Y" in 2D shape is Z in 3D world
            
            if (this._isPointInPolygon({x:rx, y:ry}, points)) {
                const wx = rx + cx;
                const wz = ry + cz;
                const elev = heightProvider(wx, wz);
                
                dummy.position.set(rx, elev, ry); // Local coords relative to chunk center group
                const s = 4 + Math.random() * 4;
                dummy.scale.set(s, s + Math.random()*2, s);
                dummy.rotation.y = Math.random() * Math.PI * 2;
                dummy.updateMatrix();
                
                outMatrices.push(dummy.matrix.clone());
            }
        }
    }

    _processRoad(way, points, cx, cz, heightProvider, outGeos, outMarkings) {
        // Improved Road Generation with varying widths and markings
        let width = 8; // Base width
        let hasMarkings = false;
        let isHighway = false;

        if (way.tags.highway === 'motorway') { width = 22; hasMarkings = true; isHighway = true; }
        else if (way.tags.highway === 'trunk') { width = 18; hasMarkings = true; isHighway = true; }
        else if (way.tags.highway === 'primary') { width = 16; hasMarkings = true; }
        else if (way.tags.highway === 'secondary') { width = 14; hasMarkings = true; }
        else if (way.tags.highway === 'tertiary') { width = 12; hasMarkings = true; }
        else if (way.tags.highway === 'residential') width = 9;
        else if (way.tags.highway === 'service') width = 6;

        const roadVertices = [];
        const markVertices = [];
        
        for(let i=0; i<points.length-1; i++) {
            const p1 = points[i];
            const p2 = points[i+1];
            
            const seg = p2.clone().sub(p1);
            const len = seg.length();
            if (len < 0.1) continue;

            const dir = seg.normalize();
            const perp = new THREE.Vector2(-dir.y, dir.x);
            
            // Sample terrain height
            const g1 = heightProvider(p1.x + cx, p1.y + cz);
            const g2 = heightProvider(p2.x + cx, p2.y + cz);
            
            // Lift road slightly above terrain to prevent z-fighting
            // Using 0.25m base lift
            const h1 = g1 + 0.25; 
            const h2 = g2 + 0.25;
            
            const hw = width / 2;
            const v1 = { x: p1.x + perp.x * hw, y: h1, z: p1.y + perp.y * hw };
            const v2 = { x: p1.x - perp.x * hw, y: h1, z: p1.y - perp.y * hw };
            const v3 = { x: p2.x + perp.x * hw, y: h2, z: p2.y + perp.y * hw };
            const v4 = { x: p2.x - perp.x * hw, y: h2, z: p2.y - perp.y * hw };
            
            roadVertices.push(
                v1.x, v1.y, v1.z,  v2.x, v2.y, v2.z,  v3.x, v3.y, v3.z,
                v2.x, v2.y, v2.z,  v4.x, v4.y, v4.z,  v3.x, v3.y, v3.z
            );

            // Generate Markings
            if (hasMarkings) {
                const mh1 = h1 + 0.05; // Lift marking slightly above road
                const mh2 = h2 + 0.05;
                const mw = 0.3; // Marking width

                // Center Line
                const m1 = { x: p1.x + perp.x * mw, y: mh1, z: p1.y + perp.y * mw };
                const m2 = { x: p1.x - perp.x * mw, y: mh1, z: p1.y - perp.y * mw };
                const m3 = { x: p2.x + perp.x * mw, y: mh2, z: p2.y + perp.y * mw };
                const m4 = { x: p2.x - perp.x * mw, y: mh2, z: p2.y - perp.y * mw };
                
                // Dashed Line Logic (Simplified)
                // For now we draw solid center lines on highways for visibility
                // Or if it's a highway, draw side lines
                
                markVertices.push(
                    m1.x, m1.y, m1.z,  m2.x, m2.y, m2.z,  m3.x, m3.y, m3.z,
                    m2.x, m2.y, m2.z,  m4.x, m4.y, m4.z,  m3.x, m3.y, m3.z
                );
            }
        }
        
        if (roadVertices.length > 0) {
            const rg = new THREE.BufferGeometry();
            rg.setAttribute('position', new THREE.Float32BufferAttribute(roadVertices, 3));
            outGeos.push(rg);
        }
        
        if (markVertices.length > 0 && outMarkings) {
            const mg = new THREE.BufferGeometry();
            mg.setAttribute('position', new THREE.Float32BufferAttribute(markVertices, 3));
            outMarkings.push(mg);
        }
    }

    _isPointInPolygon(p, polygon) {
        let isInside = false;
        let minX = polygon[0].x, maxX = polygon[0].x;
        let minY = polygon[0].y, maxY = polygon[0].y;
        for (let n = 1; n < polygon.length; n++) {
            const q = polygon[n];
            minX = Math.min(q.x, minX);
            maxX = Math.max(q.x, maxX);
            minY = Math.min(q.y, minY);
            maxY = Math.max(q.y, maxY);
        }

        if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) {
            return false;
        }

        let i = 0, j = polygon.length - 1;
        for (i, j; i < polygon.length; j = i++) {
            if ( (polygon[i].y > p.y) !== (polygon[j].y > p.y) &&
                    p.x < (polygon[j].x - polygon[i].x) * (p.y - polygon[i].y) / (polygon[j].y - polygon[i].y) + polygon[i].x ) {
                isInside = !isInside;
            }
        }
        return isInside;
    }

    _createMeshes(res, cx, cz) {
        const final = { buildings: null, water: null, roads: null, vegetation: null };
        
        // 1. Buildings (White/Grey style)
        if (res.buildings.length > 0) {
            // Using BufferGeometryUtils.mergeGeometries would be better but keeping vanilla Three
            // Creating individual meshes in a group for now, or merging manually?
            // Merging is critical for perf. We'll do a simple group for now due to complex ExtrudeGeo structure
            const group = new THREE.Group();
            res.buildings.forEach(geo => {
                const m = new THREE.Mesh(geo, this.assets.materials.osmBuilding);
                m.castShadow = true;
                m.receiveShadow = true;
                group.add(m);
            });
            group.position.set(cx, 0, cz);
            final.buildings = group;
        }

        // 2. Water (Blue Reflective)
        if (res.water.length > 0) {
            const group = new THREE.Group();
            res.water.forEach(geo => {
                const m = new THREE.Mesh(geo, this.assets.materials.water);
                group.add(m);
            });
            group.position.set(cx, 0, cz);
            final.water = group;
        }

        // 3. Roads
        if (res.roads.length > 0) {
            const group = new THREE.Group();
            
            // Road Surfaces
            res.roads.forEach(geo => {
                const m = new THREE.Mesh(geo, this.assets.materials.osmRoad);
                m.receiveShadow = true;
                group.add(m);
            });

            // Road Markings
            if (res.markings && res.markings.length > 0) {
                res.markings.forEach(geo => {
                    const m = new THREE.Mesh(geo, this.assets.materials.roadMarking);
                    group.add(m);
                });
            }

            group.position.set(cx, 0, cz);
            final.roads = group;
        }

        // 4. Forest (Instanced)
        if (res.treeMatrices.length > 0) {
            const mesh = this.assets.createInstancedMesh(
                this.assets.geometries.tree, 
                this.assets.materials.tree, 
                res.treeMatrices, 
                null, 
                cx, 
                cz
            );
            final.vegetation = mesh;
        }

        return final;
    }
}
