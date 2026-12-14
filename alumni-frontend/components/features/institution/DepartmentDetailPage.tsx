"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  INSTITUTION_DISPLAY_META,
  VALID_DEPARTMENTS_BY_INSTITUTION,
  type DepartmentSlug,
  type InstitutionSlug,
} from "./institutionRouting";
import {
  Compass,
  Cpu,
  Terminal,
  Wrench,
  Building2,
  Users,
  ShieldCheck,
  CheckCircle2,
  Award,
  Calendar,
  Phone,
  Mail,
  ArrowRight,
  ChevronRight,
  BookOpen,
  Layers,
  GraduationCap,
  Download,
  X,
  ExternalLink,
  Clock,
  Sparkles,
  Info,
  BadgeCheck,
} from "lucide-react";

export type { DepartmentSlug };

interface FacultyMember {
  name: string;
  designation: string;
  qualification: string;
  experience: string;
  subjects: string;
}

interface Laboratory {
  name: string;
  tag: string;
  description: string;
  equipment: string[];
}

interface DepartmentData {
  slug: DepartmentSlug;
  name: string;
  program: string;
  aicteCode: string;
  jeecupCode: string;
  regularSeats: number;
  lateralSeats: number;
  totalSeats: number;
  established: string;
  facultyCount: string;
  labsCount: string;
  alumniCount: string;
  overviewHeading: string;
  overviewP1: string;
  overviewP2: string;
  keyHighlights: string[];
  hod: {
    name: string;
    designation: string;
    qualification: string;
    joined: string;
    experience: string;
    specialization: string;
    bio: string;
    email: string;
    phone: string;
    photo: string;
    researchAreas: string;
    academicTenure: string;
  };
  faculty: FacultyMember[];
  laboratories: Laboratory[];
}

const departmentsData: Record<DepartmentSlug, DepartmentData> = {
  civil: {
    slug: "civil",
    name: "Department of Civil Engineering",
    program:
      "Diploma in Civil Engineering | 3-Year Technical Curriculum focusing on Structural Analysis, Geotechnical Soil Mechanics, Total Station Surveying, and Environmental Infrastructure.",
    aicteCode: "AICTE Program Code: 1-10940291 | BTEUP 322",
    jeecupCode: "322",
    regularSeats: 75,
    lateralSeats: 7,
    totalSeats: 82,
    established: "1963",
    facultyCount: "8 Faculty",
    labsCount: "4 Specialized",
    alumniCount: "1,450+",
    overviewHeading: "Structural Design, Highway Construction & Geospatial Surveying",
    overviewP1:
      "The Department of Civil Engineering, the foundational engineering discipline of SBP Government Polytechnic Azamgarh since 1963, provides rigorous practical education across structural drafting, soil mechanics, concrete technology, and public works infrastructure.",
    overviewP2:
      "Equipped with advanced survey stations, compression testing setups, and environmental testing benches, students acquire real-world field competencies preparing them for UP PWD, Indian Railways, Central Coalfields, and premier engineering contractors.",
    keyHighlights: [
      "4 Specialized Labs",
      "100% Practical Fieldwork",
      "AutoCAD & Total Station Certified",
    ],
    hod: {
      name: "Er. Arvind Kumar Singh",
      designation: "Head of Department, Civil Engineering",
      qualification: "M.Tech (Structural Engineering), B.Tech (Civil)",
      joined: "2011",
      experience: "18+ Years",
      specialization: "Structural Analysis & Reinforced Concrete",
      bio: "Leading departmental academic affairs and civil laboratory modernization. Spearheading modern surveying training with Total Stations, GPS cartography, and state public infrastructure apprentice linkages.",
      email: "hod.civil.sbpgp@gmail.com",
      phone: "+91 5462-297674 Ext. 104",
      photo:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDyZIjYg70BwlFii4UASZzHOjepZ85ZfKHn9aDDPgZ8CtbxYzFIt1ftKjr5Unb3wQQ18KBBvTIiDgAjBC677fl5UoFS6X6Z_WDE3zPQDVUujcnqBQI2WnBMeLhhVrRwJyO6YsYUGTFKPoJATY5ULDKc9hq8ERUyHhjVkbCkk8sBcdi17RucbvN7OohE-8ddap2K3f2bjFsV6ysxW8Mi8Tqsiqqm0u-yZ-yCYDQYCgvgrSLXwpUJyE0xHA",
      researchAreas:
        "Seismic structural design, fly-ash geopolymer concrete durability, high-speed rail alignment surveys.",
      academicTenure: "Senior State Technical Cadre, Gazetted Category-I Officer",
    },
    faculty: [
      {
        name: "Er. Anupam Verma",
        designation: "Lecturer (Selection Grade)",
        qualification: "M.Tech (Transportation Engg)",
        experience: "12 Years",
        subjects: "Surveying II, Highway Engineering, Pavement Design",
      },
      {
        name: "Er. Priyanka Singh",
        designation: "Lecturer",
        qualification: "M.Tech (Environmental Engg)",
        experience: "8 Years",
        subjects: "Environmental Studies, Hydraulics & Public Health Engg",
      },
      {
        name: "Er. Amit Kumar Gupta",
        designation: "Lecturer",
        qualification: "M.Tech (Geotechnical Engg)",
        experience: "6 Years",
        subjects: "Soil Mechanics & Foundation Engg, Construction Materials",
      },
      {
        name: "Shri R. N. Yadav",
        designation: "Senior Workshop Instructor",
        qualification: "Diploma (Civil Engineering)",
        experience: "20 Years",
        subjects: "Civil Workshop Practice, Field Surveying & Levelling",
      },
    ],
    laboratories: [
      {
        name: "Surveying Laboratory",
        tag: "Field Measurement & Topography",
        description:
          "Equipped with advanced survey instrumentation for cadastral mapping, differential levelling, and polygonal traversing.",
        equipment: [
          "Digital Total Stations (2-Second Accuracy)",
          "Electronic Theodolites & Auto-Levels",
          "Plane Table Sets & Prismatic Compasses",
          "Telescopic Levelling Staves & GPS Receivers",
        ],
      },
      {
        name: "Concrete & Materials Testing Lab",
        tag: "Structural Integrity Analysis",
        description:
          "Conducts destructive and non-destructive testing on concrete cubes, aggregates, cements, and reinforcing steel rebar.",
        equipment: [
          "Universal Testing Machine (UTM - 100 Tonnes)",
          "Digital Concrete Compression Testing Machine",
          "Slump Cone & Compaction Factor Apparatus",
          "Vicat Apparatus & Le Chatelier Moulds",
        ],
      },
      {
        name: "Soil Mechanics & Geotechnical Lab",
        tag: "Foundation & Soil Characterization",
        description:
          "Analyzes shear strength, grain distribution, permeability, and California Bearing Ratio (CBR) of foundation subgrades.",
        equipment: [
          "Direct Shear Testing Apparatus",
          "Motorized Sieve Shaker with Standard IS Sieves",
          "Liquid Limit & Plastic Limit Casagrande Devices",
          "Core Cutters & Sand Replacement Density Kit",
        ],
      },
      {
        name: "Transportation & Highway Engineering Lab",
        tag: "Pavement & Road Construction",
        description:
          "Evaluates bitumen viscosity, aggregate toughness, abrasion resistance, and road surface durability.",
        equipment: [
          "Aggregate Impact Value Testing Setup",
          "Los Angeles Abrasion Testing Machine",
          "Ductility Testing Apparatus for Bitumen",
          "Standard Penetrometer with Water Bath",
        ],
      },
    ],
  },
  electrical: {
    slug: "electrical",
    name: "Department of Electrical Engineering",
    program:
      "Diploma in Electrical Engineering | 3-Year Technical Curriculum focusing on Power Systems, Electrical Machines, High Voltage Grid Safety, and Industrial Automation.",
    aicteCode: "AICTE Program Code: 1-10940292 | BTEUP 328",
    jeecupCode: "328",
    regularSeats: 75,
    lateralSeats: 7,
    totalSeats: 82,
    established: "1968",
    facultyCount: "7 Faculty",
    labsCount: "4 Specialized",
    alumniCount: "1,290+",
    overviewHeading: "Power Grids, Electrical Machines & Industrial Drives",
    overviewP1:
      "The Department of Electrical Engineering provides comprehensive foundational training in AC/DC rotating machines, substation distribution layout, renewable energy converters, and micro-controller automation.",
    overviewP2:
      "Practical assignments inside our high-voltage machines lab cultivate skilled technicians prepared for UP Power Corporation Limited (UPPCL), Indian Railways, and manufacturing power distribution plants.",
    keyHighlights: [
      "4 Specialized Labs",
      "High Voltage Machine Benches",
      "Switchgear & Relay Testing",
    ],
    hod: {
      name: "Er. Mahendra Pratap",
      designation: "Head of Department, Electrical Engineering",
      qualification: "M.Tech (Power Systems), B.Tech (Electrical)",
      joined: "2014",
      experience: "15+ Years",
      specialization: "Power Distribution & Renewable Systems",
      bio: "Heading the Electrical Engineering department with focused initiatives on smart metering instrumentation, solar power generation benches, and technical training aligned with modern industrial power standards.",
      email: "hod.electrical.sbpgp@gmail.com",
      phone: "+91 5462-297674 Ext. 106",
      photo:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDyZIjYg70BwlFii4UASZzHOjepZ85ZfKHn9aDDPgZ8CtbxYzFIt1ftKjr5Unb3wQQ18KBBvTIiDgAjBC677fl5UoFS6X6Z_WDE3zPQDVUujcnqBQI2WnBMeLhhVrRwJyO6YsYUGTFKPoJATY5ULDKc9hq8ERUyHhjVkbCkk8sBcdi17RucbvN7OohE-8ddap2K3f2bjFsV6ysxW8Mi8Tqsiqqm0u-yZ-yCYDQYCgvgrSLXwpUJyE0xHA",
      researchAreas:
        "Substation automation, protective relay calibration, grid-tied photovoltaic inverters.",
      academicTenure: "State Directorate of Technical Education Cadre",
    },
    faculty: [
      {
        name: "Er. Rajesh Mishra",
        designation: "Lecturer (Selection Grade)",
        qualification: "M.Tech (Power Electronics)",
        experience: "14 Years",
        subjects: "Electrical Machines I & II, Power Electronics Drives",
      },
      {
        name: "Er. Neha Srivastava",
        designation: "Lecturer",
        qualification: "M.Tech (Control Systems)",
        experience: "9 Years",
        subjects: "Linear Control Systems, Electrical Circuits & Networks",
      },
      {
        name: "Er. Deepak Kumar",
        designation: "Lecturer",
        qualification: "M.Tech (Power Systems)",
        experience: "5 Years",
        subjects: "Transmission & Distribution, Switchgear & Protection",
      },
      {
        name: "Shri S. K. Maurya",
        designation: "Workshop Instructor",
        qualification: "Diploma (Electrical Engineering)",
        experience: "18 Years",
        subjects: "Industrial Electrical Wiring, Earth Pit Testing & Maintenance",
      },
    ],
    laboratories: [
      {
        name: "Electrical Machines Laboratory",
        tag: "Rotating Machinery & Drives",
        description:
          "Coupled DC motor-generator sets, 3-phase squirrel cage and slip-ring induction motors, and alternators.",
        equipment: [
          "DC Shunt, Series & Compound Motor Sets",
          "3-Phase Synchronous Motor & Alternator Test Benches",
          "Torque & Brake Dynamometers",
          "Auto-Transformers & Resistive Load Banks",
        ],
      },
      {
        name: "Power Electronics & Control Lab",
        tag: "Solid-State Converters",
        description:
          "Hands-on experimentation with silicon controlled rectifiers (SCR), IGBT inverters, and speed regulators.",
        equipment: [
          "Single-Phase & 3-Phase Thyristor Bridges",
          "PWM Inverter Modules & Chopper Units",
          "Digital Storage Oscilloscopes (DSO)",
          "Microcontroller Triggering Circuits",
        ],
      },
      {
        name: "Electrical Measurement & Instrumentation",
        tag: "Precision Calibration",
        description:
          "Calibration of high-accuracy wattmeters, energy meters, power factor indicators, and current transformers.",
        equipment: [
          "Kelvin Double Bridge & Wheatstone Bridges",
          "CT & PT Testing Calibrators",
          "Digital LCR Meters & Megger Insulation Testers",
          "Phase Angle & Frequency Meters",
        ],
      },
      {
        name: "Industrial Wiring & Switchgear Lab",
        tag: "Safety & Distribution",
        description:
          "Practical execution of conduit installations, distribution boards, MCB/ELCB coordination, and earth pits.",
        equipment: [
          "Industrial Control Panel Benches",
          "Electromechanical & Static Protective Relays",
          "Earth Resistance Clamp Meters",
          "High Voltage Insulation Glove Testing Kits",
        ],
      },
    ],
  },
  electronics: {
    slug: "electronics",
    name: "Department of Electronics Engineering",
    program:
      "Diploma in Electronics Engineering | 3-Year Technical Curriculum focusing on Solid-State Devices, Microprocessors, VLSI Circuits, Telecommunications, and Embedded IoT.",
    aicteCode: "AICTE Program Code: 1-10940293 | BTEUP 330",
    jeecupCode: "330",
    regularSeats: 75,
    lateralSeats: 7,
    totalSeats: 82,
    established: "1974",
    facultyCount: "6 Faculty",
    labsCount: "4 Specialized",
    alumniCount: "1,150+",
    overviewHeading: "Embedded Systems, Microcontrollers & Telecommunications",
    overviewP1:
      "The Department of Electronics Engineering prepares students in solid-state devices, microprocessors, VLSI circuit simulation, telecommunication networks, and embedded IoT architectures.",
    overviewP2:
      "Hands-on laboratory training focuses on PCB fabrication, spectrum analyzers, digital signal processing, and antenna wave propagation.",
    keyHighlights: [
      "4 Specialized Labs",
      "Microcontroller Kits & IoT Workstations",
      "PCB Prototyping Facilities",
    ],
    hod: {
      name: "Er. Sunita Tripathi",
      designation: "Head of Department, Electronics Engineering",
      qualification: "M.Tech (Digital Communication), B.Tech (ECE)",
      joined: "2013",
      experience: "16+ Years",
      specialization: "VLSI Design & Wireless Telecommunications",
      bio: "Directing curriculum development in modern embedded microcontrollers and IoT electronics. Leading placement partnerships with telecommunication and hardware manufacturing companies.",
      email: "hod.electronics.sbpgp@gmail.com",
      phone: "+91 5462-297674 Ext. 108",
      photo:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDyZIjYg70BwlFii4UASZzHOjepZ85ZfKHn9aDDPgZ8CtbxYzFIt1ftKjr5Unb3wQQ18KBBvTIiDgAjBC677fl5UoFS6X6Z_WDE3zPQDVUujcnqBQI2WnBMeLhhVrRwJyO6YsYUGTFKPoJATY5ULDKc9hq8ERUyHhjVkbCkk8sBcdi17RucbvN7OohE-8ddap2K3f2bjFsV6ysxW8Mi8Tqsiqqm0u-yZ-yCYDQYCgvgrSLXwpUJyE0xHA",
      researchAreas:
        "Wireless sensor networks, FPGA digital synthesis, embedded IoT telemetry.",
      academicTenure: "Gazetted Senior Lecturer / HOD Cadre, UP Technical Education",
    },
    faculty: [
      {
        name: "Er. Alok Ranjan",
        designation: "Lecturer (Selection Grade)",
        qualification: "M.Tech (Embedded Systems)",
        experience: "11 Years",
        subjects: "Microprocessor 8085/8086, ARM Controllers, Embedded C",
      },
      {
        name: "Er. Swati Dubey",
        designation: "Lecturer",
        qualification: "M.Tech (VLSI Design)",
        experience: "7 Years",
        subjects: "Digital Electronics, VHDL Circuit Simulation, Integrated Circuits",
      },
      {
        name: "Er. Manish Pandey",
        designation: "Lecturer",
        qualification: "M.Tech (Microwave & Optical Comm.)",
        experience: "6 Years",
        subjects: "Communication Systems, Optical Fiber & Microwave Engg",
      },
      {
        name: "Shri K. P. Vishwakarma",
        designation: "Technical Lab Officer",
        qualification: "Diploma (Electronics)",
        experience: "15 Years",
        subjects: "Electronic Fabrication, PCB Soldering & Circuit Debugging",
      },
    ],
    laboratories: [
      {
        name: "Microprocessor & Embedded Systems Lab",
        tag: "Architecture & Machine Coding",
        description:
          "Hands-on assembly coding and hardware interfacing with 8085/8086 trainer kits, ARM Cortex development boards, and Arduino/ESP32 kits.",
        equipment: [
          "8085 & 8086 Microprocessor Micro-Trainer Kits",
          "8051 Microcontroller & ARM Cortex Evaluation Boards",
          "Stepper Motor, ADC/DAC & Matrix Keyboard Interfaces",
          "Digital Logic Analyzers & Dual Trace Oscilloscopes",
        ],
      },
      {
        name: "Analog & Digital Electronics Lab",
        tag: "Circuit Prototyping",
        description:
          "Verification of semiconductor transistor characteristics, operational amplifier circuits, logic gates, flip-flops, and counters.",
        equipment: [
          "20 MHz Dual Trace Cathode Ray Oscilloscopes",
          "Function Generators (Sine, Square, Triangle)",
          "Regulated Multi-Output DC Power Supplies",
          "IC Testers (Linear & Digital)",
        ],
      },
      {
        name: "Communication Engineering Lab",
        tag: "RF, Optical & Wireless",
        description:
          "Generation and demodulation of AM, FM, PAM, PWM signals, fiber optic attenuation measurements, and antenna pattern mapping.",
        equipment: [
          "Analog & Digital Modulation Trainer Kits",
          "Optical Fiber Transmission Bench with Laser Source",
          "RF Spectrum Analyzer (Up to 1.5 GHz)",
          "Antenna Trainer Sets (Dipole, Yagi-Uda, Horn)",
        ],
      },
      {
        name: "PCB Prototyping & CAD Lab",
        tag: "Hardware Layout",
        description:
          "Schematic capture, PCB routing, chemical etching, drilling, and surface-mount device (SMD) soldering.",
        equipment: [
          "KiCad & DipTrace Electronic Design Software",
          "Photoresist Exposure & UV Developer Units",
          "High-Precision PCB Drilling Workstations",
          "Temperature-Controlled Soldering & De-soldering Stations",
        ],
      },
    ],
  },
  mechanical: {
    slug: "mechanical",
    name: "Department of Mechanical Engineering (Production)",
    program:
      "Diploma in Mechanical Engineering (Production) | 3-Year Technical Curriculum focusing on Machine Tools, Metallurgy, Thermal Power Plants, and Computer-Aided Manufacturing (CAD/CAM).",
    aicteCode: "AICTE Program Code: 1-10940294 | BTEUP 343",
    jeecupCode: "343",
    regularSeats: 75,
    lateralSeats: 7,
    totalSeats: 82,
    established: "1970",
    facultyCount: "8 Faculty",
    labsCount: "5 Specialized",
    alumniCount: "1,380+",
    overviewHeading: "Advanced Manufacturing, Machine Tools & Thermal Engineering",
    overviewP1:
      "The Department of Mechanical Engineering (Production) focuses on modern precision machining, metallurgy, foundry technology, thermal power generation, and computer-aided manufacturing (CAD/CAM).",
    overviewP2:
      "Extensive hands-on workshop training prepares diploma engineers for automotive manufacturing plants, thermal power stations, defense ordnance units, and precision engineering sectors.",
    keyHighlights: [
      "5 Specialized Workshops",
      "CNC Lathe & Milling Training",
      "Heavy Machine Tools & Foundry",
    ],
    hod: {
      name: "Er. Ramesh Chandra Tiwari",
      designation: "Head of Department, Mechanical Engineering",
      qualification: "M.Tech (Thermal & Fluid Power), B.Tech (Mechanical)",
      joined: "2010",
      experience: "19+ Years",
      specialization: "Thermal Power Engineering & CNC Manufacturing",
      bio: "Overseeing extensive central engineering workshops and machine tool facilities. Promoting industry-aligned technical training in CNC programming and industrial safety standards.",
      email: "hod.mechanical.sbpgp@gmail.com",
      phone: "+91 5462-297674 Ext. 110",
      photo:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDyZIjYg70BwlFii4UASZzHOjepZ85ZfKHn9aDDPgZ8CtbxYzFIt1ftKjr5Unb3wQQ18KBBvTIiDgAjBC677fl5UoFS6X6Z_WDE3zPQDVUujcnqBQI2WnBMeLhhVrRwJyO6YsYUGTFKPoJATY5ULDKc9hq8ERUyHhjVkbCkk8sBcdi17RucbvN7OohE-8ddap2K3f2bjFsV6ysxW8Mi8Tqsiqqm0u-yZ-yCYDQYCgvgrSLXwpUJyE0xHA",
      researchAreas:
        "Thermal efficiency optimization in steam boilers, CNC tool wear analysis, green foundry sand formulations.",
      academicTenure: "Senior Directorate Technical Cadre, Government of Uttar Pradesh",
    },
    faculty: [
      {
        name: "Er. V. K. Shukla",
        designation: "Lecturer (Selection Grade)",
        qualification: "M.Tech (Production Engineering)",
        experience: "15 Years",
        subjects: "Production Technology, Machine Tools & Metrology",
      },
      {
        name: "Er. Sandeep Chauhan",
        designation: "Lecturer",
        qualification: "M.Tech (Machine Design)",
        experience: "10 Years",
        subjects: "Theory of Machines, Strength of Materials, CAD Modeling",
      },
      {
        name: "Er. Manoj Kushwaha",
        designation: "Lecturer",
        qualification: "M.Tech (Thermal Engineering)",
        experience: "7 Years",
        subjects: "Thermodynamics, IC Engines & Heat Power Engineering",
      },
      {
        name: "Shri B. L. Maurya",
        designation: "Workshop Superintendent",
        qualification: "Diploma (Mechanical Engineering)",
        experience: "22 Years",
        subjects: "Foundry & Pattern Making, Advanced Arc & TIG/MIG Welding",
      },
    ],
    laboratories: [
      {
        name: "Machine Tool & Turning Workshop",
        tag: "Precision Machining",
        description:
          "Heavy-duty center lathes, universal shaping machines, universal milling machines, and surface grinders for metal cutting operations.",
        equipment: [
          "Center Lathes with Chucks & Steady Rests",
          "Hydraulic Shaping & Slotting Machines",
          "Horizontal & Vertical Universal Milling Machines",
          "Surface Grinding & Tool/Cutter Grinders",
        ],
      },
      {
        name: "Thermal Engineering & IC Engine Lab",
        tag: "Energy & Power Systems",
        description:
          "Performance analysis of 4-stroke petrol and diesel engines, computerized engine testing, and steam boiler test setups.",
        equipment: [
          "Single-Cylinder 4-Stroke Diesel Engine Rig with Dynamometer",
          "Multi-Cylinder Petrol Engine Test Bench",
          "Bomb Calorimeter & Redwood Viscometer",
          "Orsat Flue Gas Analyzer Set",
        ],
      },
      {
        name: "CNC & CAD/CAM Laboratory",
        tag: "Digital Manufacturing",
        description:
          "G-Code/M-Code programming, CNC turning center simulation, 3D parametric part drafting, and toolpath generation.",
        equipment: [
          "CNC Turning Trainer Center with Fanuc Controller",
          "SolidWorks & AutoCAD Engineering Workstations",
          "CNC Milling Simulator Software",
          "Profile Projector & Toolmaker Microscope",
        ],
      },
      {
        name: "Foundry, Forging & Welding Shop",
        tag: "Metal Fabrication",
        description:
          "Sand moulding, green sand testing, open hearth smithy forging, and shielded arc and gas welding bays.",
        equipment: [
          "Crucible Melting Furnace & Moulding Flasks",
          "Open Hearth Smithy Forges with Anvils & Tongs",
          "Electric Arc & Oxy-Acetylene Welding Sets",
          "MIG/TIG Advanced Welding Machines",
        ],
      },
    ],
  },
  "drone-technology": {
    slug: "drone-technology",
    name: "PG Diploma in Drone Technology",
    program:
      "1-Year Post Graduate Diploma in Drone Technology | Autonomous Aerial Systems, Avionics Integration, Flight Control Telemetry, and Geospatial Cartography.",
    aicteCode: "AICTE Approved PG Diploma | BTEUP Specialized Wing",
    jeecupCode: "PGD-DT",
    regularSeats: 30,
    lateralSeats: 0,
    totalSeats: 30,
    established: "2023",
    facultyCount: "Dedicated Cell",
    labsCount: "2",
    alumniCount: "Active",
    overviewHeading: "Autonomous Aerial Systems & Geospatial Engineering",
    overviewP1:
      "The 1-year Post Graduate Diploma in Drone Technology at Savitri Bai Phule Government Polytechnic Azamgarh prepares graduates in UAV airframe dynamics, flight controller tuning, DGCA safety regulations, and industrial photogrammetry.",
    overviewP2:
      "Trainees gain practical hands-on experience in multi-rotor assembly, LiDAR/multispectral payload calibration, agricultural surveying, and infrastructure inspection missions.",
    keyHighlights: [
      "UAV Airframe & Propulsion Integration",
      "Flight Telemetry & Autonomous Navigation",
      "Geospatial Mapping & Photogrammetry",
      "DGCA Regulatory & Airspace Safety Compliance",
    ],
    hod: {
      name: "Drone Technology Program Coordinator",
      designation: "Program Coordinator (Specialized PG Wing)",
      qualification: "BTEUP Technical Faculty Cadre",
      joined: "2023",
      experience: "State Directorate Technical Wing",
      specialization: "Embedded Avionics & Unmanned Aerial Systems",
      bio: "Coordinating curriculum delivery, flight simulation laboratories, and field survey operations for the specialized PG Diploma in Drone Technology.",
      email: "sbpgpazamgarh@gmail.com",
      phone: "05462-297674",
      photo: "/images/institution/campus-main.jpg",
      researchAreas: "UAV Telemetry, Autonomous Navigation, Precision Mapping",
      academicTenure: "Savitri Bai Phule Government Polytechnic, Azamgarh",
    },
    faculty: [],
    laboratories: [
      {
        name: "UAV Assembly & Flight Simulation Lab",
        tag: "Core Avionics Lab",
        description:
          "Equipped for multi-rotor airframe integration, flight controller calibration, and simulator-based pilot training.",
        equipment: [
          "Quadcopter & Hexacopter Development Kits",
          "Flight Simulator Workstations",
          "Telemetry & Battery Diagnostics Bench",
        ],
      },
    ],
  },
};

const BHILIHILI_ESTABLISHED_BY_DEPT: Partial<Record<DepartmentSlug, string>> = {
  civil: "2010",
  electrical: "2023",
  electronics: "2023",
};

export default function DepartmentDetailPage({
  initialSlug,
  institutionSlug = "sbp-azamgarh",
}: {
  initialSlug: DepartmentSlug;
  institutionSlug?: InstitutionSlug;
}) {
  const router = useRouter();
  const [selectedDept, setSelectedDept] = useState<DepartmentSlug>(initialSlug);
  const [isHodModalOpen, setIsHodModalOpen] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState<FacultyMember | null>(null);

  const isSbp = institutionSlug === "sbp-azamgarh";
  const institutionMeta = INSTITUTION_DISPLAY_META[institutionSlug];
  const allowedSlugs = VALID_DEPARTMENTS_BY_INSTITUTION[institutionSlug];
  const current = departmentsData[selectedDept] || departmentsData.civil;
  const effectiveEstablished = isSbp
    ? current.established
    : BHILIHILI_ESTABLISHED_BY_DEPT[selectedDept] || "2010";

  const directoryFilterHref = `/search?institution=${encodeURIComponent(
    institutionSlug
  )}&department=${encodeURIComponent(selectedDept)}`;
  const registerWithInstHref = `/register?institution=${encodeURIComponent(institutionSlug)}`;

  const handleSelectDept = (nextSlug: DepartmentSlug) => {
    setSelectedDept(nextSlug);
    router.push(`/institution/${institutionSlug}/departments/${nextSlug}`);
  };

  return (
    <div className="min-h-screen bg-slate-50/60 text-slate-800 flex flex-col font-sans">
      {/* BREADCRUMBS & TOP CONTEXT */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center gap-2 text-xs text-slate-500 font-medium">
          <Link href="/" className="hover:text-blue-600 transition-colors no-underline">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link
            href={`/institution/${institutionSlug}`}
            className="hover:text-blue-600 transition-colors no-underline"
          >
            {institutionMeta.name}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 font-semibold">{current.name}</span>
        </div>
      </div>

      {/* DEPARTMENT SELECTOR PILL STRIP */}
      <div className="sticky top-20 z-40 bg-white/95 backdrop-blur-xl border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
            <span className="text-xs uppercase tracking-wider text-slate-400 font-bold mr-2 hidden sm:inline">
              Departments:
            </span>
            {(
              [
                { slug: "civil", label: "Civil Engineering", icon: Building2 },
                { slug: "electrical", label: "Electrical Engineering", icon: Cpu },
                { slug: "electronics", label: "Electronics Engineering", icon: Terminal },
                { slug: "mechanical", label: "Mechanical (Production)", icon: Wrench },
                { slug: "drone-technology", label: "PGD Drone Technology", icon: Compass },
              ] as const
            )
              .filter((d) => allowedSlugs.includes(d.slug))
              .map((d) => {
                const Icon = d.icon;
                const isActive = selectedDept === d.slug;
                return (
                  <button
                    key={d.slug}
                    type="button"
                    onClick={() => handleSelectDept(d.slug)}
                    className={`transition-all duration-200 flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap ${
                      isActive
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{d.label}</span>
                  </button>
                );
              })}
          </div>

          <Link
            href={directoryFilterHref}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold transition-colors no-underline shrink-0"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Alumni Directory</span>
          </Link>
        </div>
      </div>

      <main className="w-full">
        {/* DEPARTMENT HEADER BANNER */}
        <section className="w-full bg-gradient-to-b from-white to-slate-50 border-b border-slate-200/80 py-10 lg:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 flex flex-col gap-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100 w-fit">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span>{isSbp ? current.aicteCode : `${institutionMeta.name} | AICTE & BTEUP Affiliated`}</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">
                  {current.name}
                </h1>

                <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
                  {current.program}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <span className="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 border border-slate-200">
                    <Users className="w-3.5 h-3.5 text-blue-600" />
                    <strong>{current.regularSeats}</strong> Regular Seats
                  </span>
                  <span className="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 border border-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <strong>{current.lateralSeats}</strong> Lateral Entry Seats
                  </span>
                  <span className="px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold flex items-center gap-1.5 border border-blue-100">
                    <Award className="w-3.5 h-3.5" />
                    Total Sanctioned: {current.totalSeats} Seats
                  </span>
                  <span className="px-3.5 py-1.5 rounded-full bg-cyan-50 text-cyan-800 text-xs font-semibold border border-cyan-200">
                    State JEECUP Code: {current.jeecupCode}
                  </span>
                </div>
              </div>

              {/* Quick Info Box (Stat Card) */}
              <div className="lg:col-span-4 bg-white rounded-3xl p-6 shadow-md border border-slate-200/80 flex flex-col gap-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Academic Summary
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Active Program
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[11px] text-slate-400 block font-medium">Established</span>
                    <span className="text-xl sm:text-2xl font-black text-slate-900">
                      {effectiveEstablished}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block font-medium">Institution</span>
                    <span className="text-sm sm:text-base font-extrabold text-blue-600">
                      {institutionMeta.shortName}
                    </span>
                  </div>
                </div>

                <Link
                  href={directoryFilterHref}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-800 text-center text-xs font-semibold transition-colors flex items-center justify-center gap-2 no-underline border border-slate-200"
                >
                  <Users className="w-4 h-4" />
                  <span>Browse Alumni in this Discipline</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* OVERVIEW & SEAT MATRIX */}
        <section className="w-full py-12 bg-slate-50/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Academic Vision */}
              <div className="lg:col-span-7 bg-white rounded-3xl p-8 shadow-sm border border-slate-200/80 flex flex-col justify-between">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2 text-blue-600">
                    <BookOpen className="w-5 h-5" />
                    <span className="text-xs uppercase font-bold tracking-wider">
                      Curriculum &amp; Technical Mission
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    {current.overviewHeading}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{current.overviewP1}</p>
                  <p className="text-sm text-slate-600 leading-relaxed">{current.overviewP2}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-6 mt-4 border-t border-slate-100">
                  {current.keyHighlights.map((hl) => (
                    <span
                      key={hl}
                      className="px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 text-xs font-medium border border-slate-200 flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                      {hl}
                    </span>
                  ))}
                </div>
              </div>

              {/* Seat Matrix Visual Card */}
              <div className="lg:col-span-5 bg-slate-100/80 rounded-3xl p-8 shadow-sm border border-slate-200 flex flex-col justify-between">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 uppercase font-bold tracking-wider">
                      Sanctioned Seat Matrix
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-semibold">
                      Session 2026-27
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">Annual Intake Breakdown</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Admission administered strictly under the Joint Entrance Examination Council
                    Uttar Pradesh (JEECUP) state counseling.
                  </p>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 flex flex-col gap-1">
                      <span className="text-xs text-slate-500">Regular Entry</span>
                      <span className="text-3xl font-black text-blue-600">
                        {current.regularSeats}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Through JEECUP Group A (3-Year Diploma)
                      </span>
                    </div>
                    <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 flex flex-col gap-1">
                      <span className="text-xs text-slate-500">Lateral Entry</span>
                      <span className="text-3xl font-black text-cyan-600">
                        {current.lateralSeats}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Direct 2nd Yr (ITI / 10+2 PCM Stream)
                      </span>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-4 mt-2 shadow-xs border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                        Total Sanctioned Capacity
                      </span>
                      <span className="text-base font-extrabold text-slate-900">
                        {current.totalSeats} Seats per Batch
                      </span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                <div className="text-slate-500 text-xs pt-4 mt-2 border-t border-slate-200 flex items-center gap-2">
                  <Info className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    Reservations applicable according to Uttar Pradesh State Government technical
                    education norms.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HEAD OF DEPARTMENT, FACULTY & LABS — Strictly scoped per institution (1.9) */}
        {isSbp ? (
          <>
        {/* HEAD OF DEPARTMENT (HOD) GOVERNANCE CARD */}
        <section className="w-full py-12 bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-2 mb-8">
              <div className="flex items-center gap-2 text-blue-600">
                <ShieldCheck className="w-5 h-5" />
                <span className="text-xs uppercase font-bold tracking-wider">
                  Departmental Governance
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Head of Department (HOD)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Directing academic coordination, laboratory safety compliance, curricula schedules,
                and technical training.
              </p>
            </div>

            <div className="bg-slate-50 rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* HOD Photo / Avatar */}
                <div className="lg:col-span-4 flex flex-col items-center text-center">
                  <div className="relative w-44 h-44 rounded-2xl overflow-hidden bg-slate-200 shadow-md mb-4 flex items-center justify-center border-2 border-white">
                    <img
                      src={current.hod.photo}
                      alt={current.hod.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 right-2 px-2.5 py-1 rounded-md bg-blue-600 text-white text-[11px] font-semibold flex items-center gap-1 shadow-sm">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      Verified HOD
                    </div>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">{current.hod.name}</h3>
                  <span className="text-xs sm:text-sm text-blue-600 font-semibold mt-0.5">
                    {current.hod.designation}
                  </span>
                  <span className="text-xs text-slate-500 mt-1">{current.hod.qualification}</span>
                </div>

                {/* HOD Details */}
                <div className="lg:col-span-8 flex flex-col justify-between gap-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="px-3 py-1 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium">
                        Joined: <strong>{current.hod.joined}</strong>
                      </span>
                      <span className="px-3 py-1 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium">
                        Experience: <strong>{current.hod.experience}</strong>
                      </span>
                      <span className="px-3 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-100 text-xs font-semibold">
                        {current.hod.specialization}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{current.hod.bio}</p>
                  </div>

                  {/* Contact Coordinates */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Mail className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] text-slate-400 uppercase font-semibold">
                          Official Email
                        </span>
                        <a
                          href={`mailto:${current.hod.email}`}
                          className="text-xs sm:text-sm text-slate-900 font-medium truncate hover:text-blue-600 transition-colors"
                        >
                          {current.hod.email}
                        </a>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                        <Phone className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] text-slate-400 uppercase font-semibold">
                          Office Intercom
                        </span>
                        <span className="text-xs sm:text-sm text-slate-900 font-medium truncate">
                          {current.hod.phone}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsHodModalOpen(true)}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold shadow-sm hover:bg-blue-700 transition-all flex items-center gap-2"
                    >
                      <Award className="w-4 h-4" />
                      <span>View Full Profile &amp; Research</span>
                    </button>
                    <a
                      href={`mailto:${current.hod.email}`}
                      className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-medium transition-colors flex items-center gap-2 no-underline"
                    >
                      <Mail className="w-4 h-4 text-slate-600" />
                      <span>Contact HOD Desk</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DEPARTMENT FACULTY DIRECTORY */}
        <section className="w-full py-12 bg-slate-50/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 text-blue-600">
                  <Award className="w-5 h-5" />
                  <span className="text-xs uppercase font-bold tracking-wider">Academic Staff</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  Department Faculty Directory
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Full-time state-appointed technical lecturers and workshop instructors assigned to
                  this department.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                <span>UP Technical Education Cadre</span>
              </div>
            </div>

            {/* Faculty Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {current.faculty.map((f) => (
                <div
                  key={f.name}
                  className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200 hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-3">
                    <div className="w-14 h-14 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xl">
                      {f.name.split(" ")[1]?.charAt(0) || "F"}
                    </div>
                    <div>
                      <span className="text-[11px] text-blue-600 uppercase font-bold tracking-wider">
                        {f.designation}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">{f.name}</h3>
                      <p className="text-xs text-slate-500">{f.qualification}</p>
                    </div>
                    <div className="text-xs text-slate-600 flex flex-col gap-1 pt-2 border-t border-slate-100">
                      <span>
                        Experience: <strong>{f.experience}</strong>
                      </span>
                      <span className="text-slate-500">
                        Subjects: <strong className="text-slate-800">{f.subjects}</strong>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedFaculty(f)}
                    className="w-full py-2 rounded-lg bg-slate-50 hover:bg-blue-50 text-blue-600 text-xs font-semibold transition-colors flex items-center justify-center gap-1 border border-slate-200"
                  >
                    <span>View Profile</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* LABORATORIES & SPECIALIZED WORKSHOPS */}
        <section className="w-full py-12 bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 text-blue-600">
                <Wrench className="w-5 h-5" />
                <span className="text-xs uppercase font-bold tracking-wider">
                  Hands-On Technical Training
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Laboratories &amp; Specialized Workshops
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Fully equipped practical testing rigs and experiment benches complying with BTEUP
                and AICTE technical mandates.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {current.laboratories.map((lab, index) => (
                <div
                  key={lab.name}
                  className="bg-slate-50 rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100">
                        Lab 0{index + 1} · {lab.tag}
                      </span>
                      <span className="text-xs text-slate-400 font-semibold">BTEUP Approved</span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">{lab.name}</h3>
                    <p className="text-sm text-slate-600 mb-4 leading-relaxed">{lab.description}</p>
                    <div className="space-y-1.5 pt-3 border-t border-slate-200 text-xs text-slate-600">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                        Key Testing Equipment &amp; Stations:
                      </span>
                      {lab.equipment.map((eq) => (
                        <div key={eq} className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>{eq}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
          </>
        ) : (
          <section className="w-full py-10 bg-white border-y border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="rounded-3xl bg-slate-50 border border-slate-200 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs uppercase font-bold tracking-wider text-blue-600">
                    {institutionMeta.name}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-1">
                    Department Administration &amp; Academic Enquiries
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Departmental faculty assignments and laboratory schedules for{" "}
                    {current.name} at Government Polytechnic Bhilihili are coordinated through the
                    Office of the Principal.
                  </p>
                </div>
                <a
                  href={`mailto:${institutionMeta.contactEmail}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors shrink-0 no-underline"
                >
                  <Mail className="w-4 h-4" />
                  <span>{institutionMeta.contactEmail}</span>
                </a>
              </div>
            </div>
          </section>
        )}

        {/* ALUMNI CONNECTION & DIRECTORY INTEGRATION BANNER */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-700 to-purple-800 p-8 sm:p-12 text-white shadow-xl overflow-hidden relative">
            <div className="relative z-10 max-w-3xl">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold mb-4">
                <Users className="w-4 h-4" />
                <span>{current.name} Alumni Circle</span>
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight mb-4">
                Connect with Alumni in {current.name.replace("Department of ", "")}
              </h2>
              <p className="text-sm sm:text-base text-blue-100 max-w-2xl mb-8 leading-relaxed">
                Explore hundreds of verified diploma graduates working in public sector
                undertakings, infrastructure contractors, and global technology firms.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href={directoryFilterHref}
                  className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-white text-blue-700 font-bold hover:bg-blue-50 transition-all shadow-md no-underline text-sm"
                >
                  <span>Browse {current.name.replace("Department of ", "")} Alumni</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href={registerWithInstHref}
                  className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-white/15 text-white backdrop-blur-md font-bold hover:bg-white/25 transition-all no-underline text-sm"
                >
                  <span>Join as an Alumnus</span>
                  <Users className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* MODAL: HOD FULL CREDENTIALS & RESEARCH */}
      <AnimatePresence>
        {isHodModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative"
            >
              <button
                type="button"
                onClick={() => setIsHodModalOpen(false)}
                className="absolute top-6 right-6 w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 font-bold text-2xl">
                  {current.hod.name.split(" ")[1]?.charAt(0) || "H"}
                </div>
                <div>
                  <span className="text-[11px] text-blue-600 uppercase font-bold tracking-wider">
                    Executive HOD Credentials
                  </span>
                  <h3 className="text-xl font-bold text-slate-900">{current.hod.name}</h3>
                  <p className="text-xs text-slate-500">{current.hod.designation}</p>
                </div>
              </div>

              <div className="space-y-3 text-sm text-slate-600 mb-6 border-y border-slate-200 py-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Highest Degree:</span>
                  <span className="font-semibold text-slate-900">{current.hod.qualification}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Administrative Rank:</span>
                  <span className="font-semibold text-slate-900">{current.hod.academicTenure}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Total Experience:</span>
                  <span className="font-semibold text-slate-900">{current.hod.experience}</span>
                </div>
                <div className="flex flex-col gap-1 pt-2 border-t border-slate-100">
                  <span className="text-slate-500">Research &amp; Specialized Areas:</span>
                  <span className="text-xs text-slate-900 font-medium">
                    {current.hod.researchAreas}
                  </span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsHodModalOpen(false)}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 transition-colors"
                >
                  Close Credentials
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: FACULTY DETAILS */}
      <AnimatePresence>
        {selectedFaculty && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative"
            >
              <button
                type="button"
                onClick={() => setSelectedFaculty(null)}
                className="absolute top-6 right-6 w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3.5 mb-5">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xl">
                  {selectedFaculty.name.split(" ")[1]?.charAt(0) || "F"}
                </div>
                <div>
                  <span className="text-[11px] text-blue-600 uppercase font-bold tracking-wider">
                    {selectedFaculty.designation}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">{selectedFaculty.name}</h3>
                  <p className="text-xs text-slate-500">{selectedFaculty.qualification}</p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 border-y border-slate-100 py-3.5 mb-5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Experience:</span>
                  <span className="font-semibold text-slate-900">{selectedFaculty.experience}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-slate-400">Teaching Subjects:</span>
                  <span className="font-medium text-slate-900">{selectedFaculty.subjects}</span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedFaculty(null)}
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                >
                  Close Profile
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
