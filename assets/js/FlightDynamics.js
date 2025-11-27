export const DYNAMICS_SECTIONS = [
    {
        title: "PART II: INTEGRATED FLIGHT DYNAMICS",
        content: "SUBJECT: INTEGRATED FLIGHT DYNAMICS: AERODYNAMIC CONTROL, ACTUATION SYSTEMS, AND PROPULSIVE MECHANICS"
    },
    {
        title: "1.0 ABSTRACT (DYNAMICS)",
        content: "Flight is not a singular event but a dynamic equilibrium of four vectors: Lift, Weight, Thrust, and Drag. This paper dissects the mechanical anatomy of an aircraft, detailing the interface between the Aerodynamic Surfaces (the shape), the Propulsion Systems (the force), and the Hydraulic/Actuation Systems (the muscle). It analyzes how these systems modulate airflow to execute the phases of flight: Takeoff, Cruise, and Landing."
    },
    {
        title: "2.0 THE AERODYNAMIC ARCHITECTURE",
        content: "The airframe is designed to manipulate air pressure. Every surface serves to disrupt or smooth the airflow to create a specific reaction.\n\n2.1 Primary Control Surfaces\nAilerons (Roll): Located on outboard wings. Differential lift causes rotation. Adverse Yaw is corrected by the Rudder.\nElevators (Pitch): Located on the Horizontal Stabilizer. Deflecting up creates tail downforce, pitching the nose up.\nRudder (Yaw): Changes vertical tail camber to push the nose Left or Right.\n\n2.2 High-Lift Devices\nSlats (Leading Edge): Re-energize the boundary layer to delay stall at high angles of attack.\nFlaps (Trailing Edge): Increase Surface Area and Camber. This massively increases Lift (allowing slow flight) but also increases Drag.\n\n2.3 Drag Management\nSpoilers: Panels that pop up to disrupt airflow. Used as Speed Brakes in the air and to dump lift on the ground for braking."
    },
    {
        title: "3.0 PROPULSION SYSTEMS",
        content: "Engines do not just push; they manage momentum exchange.\n\n3.1 Turbofan Mechanics\nN1 (The Fan): Massive front blades acting as a ducted propeller, generating ~80% of thrust.\nN2 (The Core): Compresses air, mixes with fuel, drives the turbines.\nPhysics: F=ma. The engine accelerates a large mass of air rearward.\n\n3.2 Thrust Reversers\nCascade Vanes deflect airflow forward through diagonal vents to aid aerodynamic braking upon landing."
    },
    {
        title: "4.0 HYDRAULIC ACTUATION",
        content: "4.1 Pascal’s Law\nHydraulic Systems (using Skydrol fluid) pressurized to 3,000–5,000 PSI are required to move control surfaces against tons of air resistance.\n\nThe Pump: Engine-driven pressurization.\nThe Actuator: Piston-cylinder that extends with immense force.\nRedundancy: Multiple independent systems (e.g., Green, Blue, Yellow).\nRAT (Ram Air Turbine): Emergency propeller pump that drops into the airstream if engines fail."
    },
    {
        title: "5.0 FLIGHT DYNAMICS IN ACTION",
        content: "5.1 Takeoff\nFlaps 10-20 deg. Rotation (Vr) increases AoA until Lift > Weight.\n\n5.2 Cruise\nClean wing (flaps up). Step Climbs to thinner air as fuel burns to maintain efficiency (Lift = Weight, Thrust = Drag).\n\n5.3 Descent\nIdle descent turning the aircraft into a heavy glider. Glide ratio determines range (e.g. 15:1 for B747).\n\n5.4 Landing\nFull Flaps (High Drag/Lift). Ground Effect cushions the final approach. The Flare bleeds speed. Touchdown triggers Auto-Spoilers and Auto-Brakes."
    },
    {
        title: "6.0 STABILITY AND CONTROL",
        content: "6.1 Stability\nPositive Static Stability: Aircraft naturally corrects pitch disturbances.\nYaw Dampers: Automated rudder inputs to counter Dutch Roll instability.\n\n6.2 Fly-By-Wire (FBW)\nNo mechanical link. The computer interprets pilot intent (e.g., 'roll rate'), checks the flight envelope, and commands actuators with precision."
    },
    {
        title: "7.0 CONCLUSION (DYNAMICS)",
        content: "An aircraft is a collection of systems fighting the atmosphere. The Propulsion overcomes Drag; the Wings overcome Gravity; the Stabilizers overcome chaos; and the Hydraulics overcome the forces involved. The successful integration of these systems allows for the suspension of tons of metal in the upper atmosphere."
    }
];