/**
 * Subjects grouped the way students in Pakistan look for them.
 * A subject can appear in several groups (e.g. Physics is taught at every school level).
 * Names must match rows in `public.subjects` — see supabase/migrations/s_002_more_subjects.sql.
 */
export type SubjectGroup = { id: string; title: string; blurb: string; subjects: string[] };

export const SUBJECT_GROUPS: SubjectGroup[] = [
  {
    id: 'o-level',
    title: 'O Level / IGCSE',
    blurb: 'Cambridge O Level and IGCSE subjects.',
    subjects: [
      'Mathematics', 'Additional Mathematics', 'Physics', 'Chemistry', 'Biology', 'English Language',
      'English Literature', 'Urdu', 'Islamiyat', 'Pakistan Studies', 'Computer Science', 'Economics',
      'Accounting', 'Business Studies', 'Commerce', 'Sociology', 'Statistics', 'Environmental Management',
      'Global Perspectives', 'Travel & Tourism', 'Art & Design', 'Arabic', 'French', 'German', 'Chinese',
      'History', 'Geography', 'Combined Science', 'Information & Communication Technology',
    ],
  },
  {
    id: 'a-level',
    title: 'A Level (AS & A2)',
    blurb: 'Cambridge and Edexcel A Level subjects.',
    subjects: [
      'Mathematics', 'Further Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science',
      'Information Technology', 'Economics', 'Accounting', 'Business Studies', 'Psychology', 'Sociology',
      'Law', 'English Language', 'English Literature', 'General Paper', 'Thinking Skills', 'History',
      'Geography', 'Media Studies', 'Urdu', 'Arabic', 'French', 'Art & Design', 'Marine Science',
      'Environmental Management', 'Global Perspectives', 'Statistics',
    ],
  },
  {
    id: 'matric',
    title: 'Matric (Class 9–10)',
    blurb: 'Federal and provincial board SSC subjects (Science and Arts groups).',
    subjects: [
      'Mathematics', 'General Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science',
      'English', 'Urdu', 'Islamiyat', 'Pakistan Studies', 'Tarjuma-tul-Quran', 'General Science',
      'Education', 'Civics', 'Home Economics', 'Health & Physical Education', 'Economics', 'Geography',
      'History', 'Arabic', 'Persian', 'Punjabi', 'Sindhi', 'Pashto', 'Art & Design', 'Food & Nutrition',
    ],
  },
  {
    id: 'intermediate',
    title: 'Intermediate (FSc / ICS / ICom / FA)',
    blurb: 'HSSC subjects for pre-medical, pre-engineering, ICS, ICom and FA.',
    subjects: [
      'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Statistics', 'Economics',
      'English', 'Urdu', 'Islamiyat', 'Pakistan Studies', 'Tarjuma-tul-Quran', 'Principles of Accounting',
      'Principles of Economics', 'Principles of Commerce', 'Business Mathematics', 'Business Statistics',
      'Banking', 'Psychology', 'Sociology', 'Education', 'Civics', 'Political Science', 'Philosophy',
      'History', 'Geography', 'Library Science', 'Health & Physical Education', 'Fine Arts', 'Persian',
      'Punjabi', 'Arabic',
    ],
  },
  {
    id: 'university',
    title: 'University & college',
    blurb: 'Undergraduate and postgraduate courses.',
    subjects: [
      'Calculus', 'Linear Algebra', 'Discrete Mathematics', 'Differential Equations',
      'Probability & Statistics', 'Numerical Analysis', 'Programming Fundamentals',
      'Object-Oriented Programming', 'Data Structures & Algorithms', 'Database Systems',
      'Operating Systems', 'Computer Networks', 'Software Engineering', 'Theory of Automata',
      'Compiler Construction', 'Computer Architecture', 'Digital Logic Design', 'Artificial Intelligence',
      'Machine Learning', 'Data Science', 'Web Development', 'Mobile App Development', 'Cyber Security',
      'Cloud Computing', 'Electrical Circuits', 'Electronics', 'Signals & Systems', 'Control Systems',
      'Thermodynamics', 'Fluid Mechanics', 'Engineering Mechanics', 'Engineering Drawing',
      'Financial Accounting', 'Cost Accounting', 'Managerial Accounting', 'Corporate Finance',
      'Microeconomics', 'Macroeconomics', 'Econometrics', 'Marketing', 'Human Resource Management',
      'Business Communication', 'Organic Chemistry', 'Biochemistry', 'Microbiology', 'Anatomy',
      'Physiology', 'Pharmacology', 'Law', 'International Relations', 'Mass Communication',
      'Linguistics', 'English Literature', 'Psychology',
    ],
  },
  {
    id: 'test-prep',
    title: 'Test preparation',
    blurb: 'Entry tests, language tests and professional exams.',
    subjects: [
      'MDCAT Preparation', 'ECAT Preparation', 'NUST NET Preparation', 'LUMS LCAT Preparation',
      'NTS / GAT Preparation', 'SAT Preparation', 'IELTS Preparation', 'TOEFL Preparation',
      'PTE Preparation', 'Duolingo English Test', 'GRE Preparation', 'GMAT Preparation',
      'CSS Preparation', 'PPSC / FPSC Preparation', 'ACCA', 'CA (ICAP)',
    ],
  },
  {
    id: 'languages',
    title: 'Languages & Quran',
    blurb: 'Speak, read and write — at any age.',
    subjects: [
      'Spoken English', 'Quran & Tajweed', 'Arabic', 'Urdu', 'French', 'German', 'Chinese', 'Turkish',
      'Korean', 'Japanese', 'Spanish', 'Persian',
    ],
  },
  {
    id: 'skills',
    title: 'Skills & hobbies',
    blurb: 'Practical skills beyond the syllabus.',
    subjects: [
      'Programming', 'Graphic Design', 'Digital Marketing', 'Video Editing', 'Microsoft Office',
      'Public Speaking', 'Creative Writing', 'Calligraphy', 'Music', 'Chess',
    ],
  },
];

/** Every distinct subject name in the catalog. */
export const ALL_CATALOG_SUBJECTS = Array.from(new Set(SUBJECT_GROUPS.flatMap((g) => g.subjects))).sort();
