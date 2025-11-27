export class Atmosphere {
    getAt(altitude) {
        // ISA Atmosphere Model (Troposphere < 11km)
        const T0 = 288.15; // K
        const P0 = 101325; // Pa
        const L = 0.0065;  // K/m
        const R = 287.05;  // J/(kg·K)
        const g = 9.80665; 

        // Clamp alt for simulation stability
        const h = Math.max(0, Math.min(altitude, 30000));
        
        let T, P;
        if (h < 11000) {
            T = T0 - (L * h);
            P = P0 * Math.pow((1 - (L * h) / T0), (g / (R * L)));
        } else {
            // Stratosphere
            T = 216.65;
            const P11 = 22632.1;
            P = P11 * Math.exp((-g * (h - 11000)) / (R * T));
        }

        const rho = P / (R * T);
        const a = Math.sqrt(1.4 * R * T); // Speed of Sound

        return { rho, a, P, T };
    }
}

