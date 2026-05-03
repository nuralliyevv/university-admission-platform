export const universities = [
  {
    id: "kbtu",
    name: "KBTU",
    city: "Almaty",
    location: "Tole bi 59",
    minScore: 105,
    tuitionUsdPerYear: 5600,
    languages: ["Kazakh", "Russian", "English"],
    specializations: ["Computer Science", "Information Systems", "Petroleum Engineering", "Business Analytics"],
    admissionCriteria: "UNT score, motivation letter, and interview for selected programs.",
    programs: [
      {
        faculty: "School of Information Technology and Engineering",
        description: "Focus on software engineering, data systems, and practical industry projects."
      },
      {
        faculty: "Business School",
        description: "Programs in digital management and analytics with startup-oriented electives."
      }
    ],
    deadlines: {
      applicationOpen: "2026-06-01",
      documentDeadline: "2026-07-20",
      examOrInterview: "2026-07-25",
      finalDecision: "2026-08-05"
    },
    requiredDocuments: [
      "National ID / Passport",
      "UNT certificate",
      "School transcript",
      "Motivation letter",
      "Medical form 075/U"
    ],
    verifiedReviews: [
      {
        id: "kbtu-r1",
        author: "Aruzhan B.",
        rating: 5,
        text: "Strong IT ecosystem, clear deadlines, and active student mentoring.",
        verified: true,
        date: "2026-02-11"
      },
      {
        id: "kbtu-r2",
        author: "Timur S.",
        rating: 4,
        text: "Admission process is competitive, but support team responds quickly.",
        verified: true,
        date: "2026-01-28"
      }
    ]
  },
  {
    id: "nu",
    name: "Nazarbayev University",
    city: "Astana",
    location: "Kabanbay Batyr Avenue 53",
    minScore: 120,
    tuitionUsdPerYear: 0,
    languages: ["English"],
    specializations: ["Computer Science", "Mechanical Engineering", "Biological Sciences", "Public Policy"],
    admissionCriteria: "NUET/SAT or equivalent, English proficiency, and competitive profile review.",
    programs: [
      {
        faculty: "School of Sciences and Humanities",
        description: "Research-led programs with strong emphasis on critical thinking and writing."
      },
      {
        faculty: "School of Engineering and Digital Sciences",
        description: "Modern labs and international faculty for high-demand technical fields."
      }
    ],
    deadlines: {
      applicationOpen: "2026-05-15",
      documentDeadline: "2026-07-10",
      examOrInterview: "2026-07-18",
      finalDecision: "2026-08-01"
    },
    requiredDocuments: [
      "Passport / ID",
      "Academic transcript",
      "English test certificate",
      "Standardized test results (if required)",
      "Recommendation letters"
    ],
    verifiedReviews: [
      {
        id: "nu-r1",
        author: "Dana K.",
        rating: 5,
        text: "Excellent academic environment and transparent communication.",
        verified: true,
        date: "2026-03-03"
      }
    ]
  },
  {
    id: "kaznu",
    name: "Al-Farabi KazNU",
    city: "Almaty",
    location: "Al-Farabi Avenue 71",
    minScore: 90,
    tuitionUsdPerYear: 2400,
    languages: ["Kazakh", "Russian", "English"],
    specializations: ["Law", "Journalism", "International Relations", "Physics", "Mathematics"],
    admissionCriteria: "UNT score and program-specific requirements.",
    programs: [
      {
        faculty: "Faculty of International Relations",
        description: "Programs with diplomacy, security, and global studies tracks."
      },
      {
        faculty: "Faculty of Physics and Technology",
        description: "Strong foundation in research and applied physics disciplines."
      }
    ],
    deadlines: {
      applicationOpen: "2026-06-10",
      documentDeadline: "2026-07-25",
      examOrInterview: "2026-07-30",
      finalDecision: "2026-08-12"
    },
    requiredDocuments: [
      "National ID",
      "UNT certificate",
      "Transcript",
      "Medical form 075/U",
      "Photo 3x4"
    ],
    verifiedReviews: [
      {
        id: "kaznu-r1",
        author: "Madi N.",
        rating: 4,
        text: "Wide choice of programs and strong campus life.",
        verified: true,
        date: "2026-02-20"
      }
    ]
  },
  {
    id: "sdu",
    name: "SDU University",
    city: "Kaskelen",
    location: "Abylai Khan 1/1",
    minScore: 85,
    tuitionUsdPerYear: 3200,
    languages: ["Kazakh", "Russian", "English"],
    specializations: ["Computer Science", "Education", "Translation Studies", "Finance"],
    admissionCriteria: "UNT score and internal screening for selected majors.",
    programs: [
      {
        faculty: "Faculty of Engineering and Natural Sciences",
        description: "Hands-on software and data courses with project-based assessments."
      },
      {
        faculty: "Faculty of Law and Social Sciences",
        description: "Applied social science programs oriented to local and regional markets."
      }
    ],
    deadlines: {
      applicationOpen: "2026-06-05",
      documentDeadline: "2026-07-22",
      examOrInterview: "2026-07-27",
      finalDecision: "2026-08-09"
    },
    requiredDocuments: [
      "ID / Passport",
      "UNT certificate",
      "Transcript",
      "Medical form",
      "Motivation statement"
    ],
    verifiedReviews: [
      {
        id: "sdu-r1",
        author: "Yerassyl T.",
        rating: 4,
        text: "Good value for tuition and approachable advisors.",
        verified: true,
        date: "2026-02-08"
      }
    ]
  },
  {
    id: "satbayev",
    name: "Satbayev University",
    city: "Almaty",
    location: "Satpayev Street 22a",
    minScore: 80,
    tuitionUsdPerYear: 2200,
    languages: ["Kazakh", "Russian", "English"],
    specializations: ["Mining", "Civil Engineering", "Automation", "Geology", "IT"],
    admissionCriteria: "UNT score and faculty-specific document review.",
    programs: [
      {
        faculty: "Institute of Automation and Information Technologies",
        description: "Programs in software, control systems, and industrial informatics."
      },
      {
        faculty: "Mining and Metallurgical Institute",
        description: "Industry-integrated training in core engineering sectors."
      }
    ],
    deadlines: {
      applicationOpen: "2026-06-01",
      documentDeadline: "2026-07-24",
      examOrInterview: "2026-07-29",
      finalDecision: "2026-08-10"
    },
    requiredDocuments: [
      "ID",
      "UNT certificate",
      "Transcript",
      "Medical form",
      "6 photos 3x4"
    ],
    verifiedReviews: [
      {
        id: "sat-r1",
        author: "Kamila R.",
        rating: 4,
        text: "Great technical focus and many practical labs.",
        verified: true,
        date: "2026-01-19"
      }
    ]
  },
  {
    id: "aitu",
    name: "Astana IT University",
    city: "Astana",
    location: "Mangilik El C1",
    minScore: 92,
    tuitionUsdPerYear: 3600,
    languages: ["Kazakh", "Russian", "English"],
    specializations: ["Cybersecurity", "Big Data", "Media Technologies", "Telecom"],
    admissionCriteria: "UNT score, profile subject requirements, and online document validation.",
    programs: [
      {
        faculty: "Faculty of Digital Transformation",
        description: "Modern programs in cybersecurity, AI systems, and data engineering."
      }
    ],
    deadlines: {
      applicationOpen: "2026-06-12",
      documentDeadline: "2026-07-26",
      examOrInterview: "2026-07-31",
      finalDecision: "2026-08-13"
    },
    requiredDocuments: [
      "National ID",
      "UNT certificate",
      "Transcript",
      "Medical form",
      "Portfolio (optional for selected programs)"
    ],
    verifiedReviews: [
      {
        id: "aitu-r1",
        author: "Sanzhar I.",
        rating: 5,
        text: "Very relevant IT curriculum and active startup events.",
        verified: true,
        date: "2026-03-11"
      }
    ]
  }
];

export const roadmapTemplate = [
  {
    step: "Define your goals",
    details: "Choose desired major, budget range, city, and language of study.",
    deadline: "2026-05-20"
  },
  {
    step: "Build your university shortlist",
    details: "Compare 3-5 universities by program fit, tuition, and entry score.",
    deadline: "2026-06-05"
  },
  {
    step: "Collect mandatory documents",
    details: "Prepare ID, UNT, transcript, medical forms, and motivation letter.",
    deadline: "2026-07-10"
  },
  {
    step: "Submit applications",
    details: "Upload documents and verify submission status for each university.",
    deadline: "2026-07-25"
  },
  {
    step: "Attend interviews / internal tests",
    details: "Join additional assessments required by selected universities.",
    deadline: "2026-07-31"
  },
  {
    step: "Track admission decisions",
    details: "Monitor decision letters, scholarship updates, and enrollment actions.",
    deadline: "2026-08-15"
  }
];
