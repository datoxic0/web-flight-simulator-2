export class Coordinates {
    constructor() {
        this.ZOOM = 13;
        this.originLat = 0;
        this.originLon = 0;
        this.resolution = 1;
        this.worldOffsetX = 0;
        this.worldOffsetZ = 0;
    }

    setOrigin(lat, lon) {
        this.originLat = lat;
        this.originLon = lon;
        
        const latRad = this.originLat * Math.PI / 180;
        this.resolution = 156543.03 * Math.cos(latRad) / Math.pow(2, this.ZOOM);

        const originPoint = this.latLonToWorldPixel(this.originLat, this.originLon);
        this.worldOffsetX = originPoint.x;
        this.worldOffsetZ = originPoint.y;
    }

    // Returns absolute global pixels
    latLonToWorldPixel(lat, lon) {
        const x = (lon + 180) / 360;
        const sinLat = Math.sin(lat * Math.PI / 180);
        const clampedSin = Math.max(Math.min(sinLat, 0.9999), -0.9999);
        const y = 0.5 - Math.log((1 + clampedSin) / (1 - clampedSin)) / (4 * Math.PI);
        const mapSize = 256 * Math.pow(2, this.ZOOM);
        return { x: x * mapSize, y: y * mapSize };
    }

    worldPositionToLatLon(x, z) {
        const mapSize = 256 * Math.pow(2, this.ZOOM);
        const pxX = this.worldOffsetX + (x / this.resolution);
        const pxY = this.worldOffsetZ + (z / this.resolution);
        const xNorm = pxX / mapSize;
        const yNorm = pxY / mapSize;
        const lon = xNorm * 360 - 180;
        const latRad = Math.atan(Math.sinh(Math.PI * (1 - 2 * yNorm)));
        const lat = latRad * 180 / Math.PI;
        return { lat, lon };
    }

    worldToTile(worldX, worldZ) {
        const absPixelX = this.worldOffsetX + (worldX / this.resolution);
        const absPixelY = this.worldOffsetZ + (worldZ / this.resolution);
        return { 
            x: Math.floor(absPixelX / 256), 
            y: Math.floor(absPixelY / 256) 
        };
    }
    
    shiftOrigin(dx, dz) {
        this.worldOffsetX += dx / this.resolution;
        this.worldOffsetZ += dz / this.resolution;
    }
}

