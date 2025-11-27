export const AVIONICS_SECTIONS = [
    {
        title: "PART III: AVIONIC ARCHITECTURES",
        content: "SUBJECT: AVIONIC ARCHITECTURES: NAVIGATION, SURVEILLANCE, AUTOMATION, AND FORENSIC DATA SYSTEMS"
    },
    {
        title: "1.0 ABSTRACT (AVIONICS)",
        content: "This treatise explores the electronic nervous system of modern aviation. It delineates the transition from terrestrial radio navigation to satellite-based precision, the mechanics of autonomous flight control logic, the physics of radar surveillance, and the ruggedized data preservation systems used in accident investigation."
    },
    {
        title: "2.0 NAVIGATION SYSTEMS",
        content: "How an aircraft determines its coordinates in four-dimensional space (Latitude, Longitude, Altitude, Time).\n\n2.1 Inertial Reference Systems (IRS/IRU)\nThe primary navigation source for transoceanic aircraft. It is autonomous and jam-proof.\nMechanics: Utilizing Ring Laser Gyroscopes (RLG). Two beams of laser light are sent in opposite directions around a triangular path. The interference pattern measures angular change (Sagnac Effect).\nSchuler Tuning: Accounts for Earth's curvature so the 'down' vector always points to the center of the planet.\n\n2.2 GNSS (GPS/Galileo)\nUses Time-of-Arrival physics from at least four satellites to triangulate position.\nRNP (Required Navigation Performance): Monitors actual vs calculated position error (e.g., RNP 0.1).\n\n2.3 Radio Navigation (Legacy)\nVOR: Ground stations transmit phase-difference signals for bearing.\nILS: Localizer (Lateral) and Glideslope (Vertical) beams for precision landing."
    },
    {
        title: "3.0 SURVEILLANCE AND TRACKING",
        content: "3.1 Primary Surveillance Radar (PSR)\nNon-cooperative. Emits RF pulses that reflect off the metal skin. Calculates distance via time-of-flight. Susceptible to ground clutter.\n\n3.2 Secondary Surveillance Radar (SSR)\nCooperative. Ground interrogates, Transponder replies.\nMode A: Squawk Code (4-digit identity).\nMode C: Pressure Altitude.\nMode S: Unique 24-bit address and data link.\n\n3.3 ADS-B (Automatic Dependent Surveillance-Broadcast)\nThe aircraft determines its own position via GPS and broadcasts it. 'ADS-B In' allows cockpit display of traffic (TIS-B) and weather (FIS-B)."
    },
    {
        title: "4.0 AUTOMATION LOGIC",
        content: "4.1 Flight Management System (FMS)\nThe central computer.\nLNAV: Commands autopilot to follow GPS waypoints.\nVNAV: Builds vertical profile (Climb, Cruise, Descent) optimizing fuel and altitude constraints.\n\n4.2 Autopilot / Flight Director (AFDS)\nFlight Director (FD): The 'Brain' - calculates commands (V-Bars).\nAutopilot (AP): The 'Muscle' - servos moving actuators.\nAutothrottle (A/T): Computers moving thrust levers to maintain target speed/mach.\n\n4.3 TCAS (Traffic Collision Avoidance System)\nIndependent safety net. Interrogates nearby transponders.\nRA (Resolution Advisory): 'CLIMB, CLIMB' or 'DESCEND, DESCEND'. Pilots must follow TCAS RA over ATC instructions."
    },
    {
        title: "5.0 FORENSIC PRESERVATION (BLACK BOXES)",
        content: "Painted International Orange. Fitted with ULBs (37.5kHz pingers).\n\n5.1 Flight Data Recorder (FDR)\nRecords parametric data (88-1000+ parameters) for 25 hours. Solid-state memory encased in titanium. Tested to 3,400 Gs and 1,100°C fire.\n\n5.2 Cockpit Voice Recorder (CVR)\nRecords audio environment: Pilot mics, Area mic (ambient), and Datalink text. Typically a 2-hour loop."
    },
    {
        title: "6.0 SAFETY & TERRAIN SYSTEMS",
        content: "6.1 EGPWS (Enhanced Ground Proximity Warning System)\nUses internal 3D terrain database. Look-ahead logic projects flight path. Triggers 'TERRAIN AHEAD, PULL UP' if impact predicted. Uses Radio Altimeter for final 2,500ft AGL accuracy.\n\n6.2 Weather Radar (WXR)\nNose cone flat-plate antenna sweeps to detect precipitation density.\nGreen: Light.\nYellow: Moderate.\nRed: Heavy/Hail.\nMagenta: Turbulence (Doppler shift)."
    },
    {
        title: "7.0 SUMMARY (AVIONICS)",
        content: "Modern aviation navigation is a shift from 'Reactive' to 'Predictive'.\n\nPast: Radio beacon to radio beacon, tracked by radar refreshing every 12s.\nPresent: Aircraft calculate position to within meters, broadcast via ADS-B, and use onboard databases (EGPWS/TCAS) to prevent collisions even if the pilot is disoriented."
    }
];