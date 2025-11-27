export const COMPENDIUM_SECTIONS = [
    {
        title: "PART IV: EXECUTIVE DOSSIER",
        content: "COMPENDIUM OF AERONAUTICAL ENGINEERING AND FLIGHT DYNAMICS"
    },
    {
        title: "OVERVIEW",
        content: "This compendium synthesizes the complete scope of aerospace engineering discussed herein, ranging from the fundamental laws of fluid dynamics to the complex avionics of fifth-generation fighters. It bridges the gap between theoretical physics (Bernoulli/Newton) and practical application (airframe architecture, propulsion, and control systems)."
    },
    {
        title: "I. THE PHYSICS OF AERODYNAMICS (THE \"WHY\")",
        content: "Flight is defined by the manipulation of fluid pressure and the management of four vector forces: Lift, Weight, Thrust, and Drag.\n\nLift Generation: Achieved through Bernoulli’s Principle (pressure differential) and Newton’s Third Law (flow turning). The Kutta-Joukowski theorem quantifies this via circulation.\n\nDrag Profiles: The resistance to motion is categorized as Parasite Drag (skin friction/form) and Induced Drag (lift-dependent wingtip vortices).\n\nCompressibility: As aircraft approach the speed of sound (Mach 1), air becomes compressible, creating shockwaves. Design features like swept wings (Boeing 747) and area ruling (fuselage pinching) mitigate wave drag."
    },
    {
        title: "II. AIRCRAFT ARCHITECTURES AND PROPULSION (THE \"WHAT\")",
        content: "Aircraft are categorized by their method of lift and mission profile.\n\nFixed-Wing Transports: Optimized for Lift-to-Drag (L/D) efficiency. High-bypass turbofans (e.g., GE9X) accelerate large air masses slowly for fuel economy. (e.g., Boeing 777, Airbus A350).\n\nTactical Fighters: Optimized for Specific Excess Power (Ps) and agility. They often utilize Relaxed Static Stability (RSS), requiring flight computers to maintain control. (e.g., F-16, F-22).\n\nRotary-Wing (Helicopters): Generate lift via rotating airfoils. They face unique challenges like Dissymmetry of Lift (advancing vs. retreating blades) and require complex articulated rotor heads. (e.g., AH-64 Apache).\n\nStrategic/Reconnaissance: Specialized platforms pushing physical limits, such as the SR-71 Blackbird (Ramjet/Thermal Expansion) or the B-2 Spirit (Flying Wing/Stealth)."
    },
    {
        title: "III. FLIGHT DYNAMICS AND CONTROL SYSTEMS (THE \"HOW\")",
        content: "Control is achieved by altering the aircraft's geometry to disrupt airflow, powered by high-pressure Hydraulic Systems (Pascal's Law).\n\nThe Control Surfaces:\nRoll: Ailerons (differential lift).\nPitch: Elevators (tail downforce).\nYaw: Rudders (side force).\n\nHigh-Lift Devices: Slats (Leading Edge) and Flaps (Trailing Edge) extend to increase surface area and camber, allowing heavy aircraft to fly at low speeds for landing.\n\nVTOL/STOVL Mechanics: Aircraft like the F-35B and V-22 Osprey utilize Thrust Vectoring (swiveling nozzles) to transition from jet-borne lift (hover) to wing-borne lift (cruise)."
    },
    {
        title: "IV. THE HUMAN-MACHINE INTERFACE (THE COCKPIT)",
        content: "The evolution of the Flight Deck reflects a shift from raw mechanical inputs to systems management.\n\nFighter Philosophy (HOTAS): \"Hands On Throttle And Stick.\" The pilot controls radar and weapons via switches on the flight controls. Information is projected via HUD (Head-Up Display) or HMDS (Helmet Mounted Display). Fly-By-Wire (Airbus) interprets pilot inputs as \"rate demands\" rather than direct surface movements, offering envelope protection (anti-stall).\n\nTransport Philosophy (Dark Cockpit): Automated systems monitoring. If no lights are on, systems are nominal.\n\nHelicopter Philosophy: Decoupled sighting systems (Apache Monocle) allowing the gunner to aim weapons by looking at targets, independent of the flight path."
    },
    {
        title: "V. TECHNOLOGICAL EVOLUTION (PAST, PRESENT, FUTURE)",
        content: "Materials: The industry has shifted from Aluminum (isotropic, fatigue-prone) to Carbon Fiber Composites (anisotropic, high strength-to-weight, corrosion-resistant), as seen in the Boeing 787.\n\nPropulsion: A trajectory from Piston (Otto Cycle) -> Turbojet -> Turbofan -> Future Hydrogen/Electric architectures.\n\nThe Future: The integration of Morphing Wings (shape-shifting surfaces), Scramjets (Hypersonic travel > Mach 5), and AI-driven single-pilot operations."
    },
    {
        title: "VI. CONCLUSION",
        content: "Aviation is the equilibrium of opposing forces. Whether it is a glider utilizing potential energy or a fighter jet utilizing raw thrust vectoring, the core principle remains: the controlled management of energy and momentum against the fluid resistance of the atmosphere. We have mastered the shape (aerodynamics); the future lies in the optimization of the energy source (propulsion) and the autonomy of the operator (avionics)."
    }
];