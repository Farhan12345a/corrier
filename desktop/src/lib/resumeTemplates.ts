export interface WorkExp {
  title: string
  company: string
  location: string
  dates: string
  bullets: string[]
}

export interface Edu {
  degree: string
  school: string
  location: string
  year: string
}

export interface ResumeTemplate {
  id: string
  title: string
  category: string
  name: string
  email: string
  phone: string
  location: string
  linkedin: string
  summary: string
  experiences: WorkExp[]
  education: Edu[]
  skills: string
  certifications: string
}

export const CATEGORIES = [
  'General',
  'Administrative',
  'Executive',
  'Hourly | Front Line Staff',
  'Management',
  'Sales',
  'Technology',
  'Healthcare',
  'Education',
]

export const TEMPLATES: ResumeTemplate[] = [
  // ── General ──────────────────────────────────────────────────────────────
  {
    id: 'general-reverse-chronological',
    title: 'General – Reverse Chronological Format',
    category: 'General',
    name: 'Jordan Taylor',
    email: 'jordan.taylor@email.com',
    phone: '(555) 123-4567',
    location: 'Chicago, IL',
    linkedin: 'linkedin.com/in/jordantaylor',
    summary:
      'Results-driven professional with 7+ years of experience delivering measurable outcomes across cross-functional teams. Adept at problem-solving, process improvement, and building collaborative relationships to meet organizational goals.',
    experiences: [
      {
        title: 'Senior Analyst',
        company: 'Apex Solutions',
        location: 'Chicago, IL',
        dates: 'Jan 2021 – Present',
        bullets: [
          'Led a team of 6 analysts, increasing department efficiency by 22%.',
          'Developed dashboards reducing reporting turnaround from 5 days to 1 day.',
          'Presented quarterly performance reviews to C-suite leadership.',
        ],
      },
      {
        title: 'Analyst',
        company: 'Metro Consulting Group',
        location: 'Chicago, IL',
        dates: 'Jun 2017 – Dec 2020',
        bullets: [
          'Managed data collection and analysis for 12 concurrent client projects.',
          'Automated weekly reporting using Excel macros, saving 8 hours/week.',
        ],
      },
    ],
    education: [
      { degree: 'B.S. Business Administration', school: 'University of Illinois', location: 'Urbana-Champaign, IL', year: '2017' },
    ],
    skills: 'Data Analysis, Microsoft Office Suite, Excel, PowerPoint, Project Management, Communication, Problem Solving',
    certifications: '',
  },

  // ── Administrative ────────────────────────────────────────────────────────
  {
    id: 'administrative-assistant',
    title: 'Administrative Assistant',
    category: 'Administrative',
    name: 'Morgan Lee',
    email: 'morgan.lee@email.com',
    phone: '(555) 234-5678',
    location: 'Dallas, TX',
    linkedin: 'linkedin.com/in/morganlee',
    summary:
      'Detail-oriented Administrative Assistant with 4+ years of experience providing executive support, managing calendars, and coordinating office operations in fast-paced environments.',
    experiences: [
      {
        title: 'Administrative Assistant',
        company: 'Cornerstone Financial',
        location: 'Dallas, TX',
        dates: 'Mar 2020 – Present',
        bullets: [
          'Managed complex calendars and travel arrangements for 3 senior executives.',
          'Processed and tracked expense reports totaling $500K+ annually.',
          'Coordinated quarterly all-hands meetings for 200+ employees.',
          'Maintained office supply inventory, reducing costs by 15% through vendor negotiations.',
        ],
      },
      {
        title: 'Receptionist',
        company: 'Dallas Medical Group',
        location: 'Dallas, TX',
        dates: 'Jun 2018 – Feb 2020',
        bullets: [
          'Greeted and directed 100+ visitors daily with a professional, welcoming manner.',
          'Managed multi-line phone system and routed calls to appropriate departments.',
        ],
      },
    ],
    education: [
      { degree: 'A.A.S. Office Administration', school: 'Richland College', location: 'Dallas, TX', year: '2018' },
    ],
    skills: 'Microsoft Office 365, Google Workspace, Calendar Management, Travel Coordination, Data Entry, DocuSign, QuickBooks, Communication',
    certifications: 'Microsoft Office Specialist (MOS), 2019',
  },

  {
    id: 'senior-administrative-assistant',
    title: 'Senior Administrative Assistant',
    category: 'Administrative',
    name: 'Casey Rivera',
    email: 'casey.rivera@email.com',
    phone: '(555) 345-6789',
    location: 'Atlanta, GA',
    linkedin: 'linkedin.com/in/caseyrivera',
    summary:
      'Seasoned Senior Administrative Assistant with 10+ years supporting C-level executives and managing high-priority operations. Expertise in process improvement, confidential communications, and cross-departmental coordination.',
    experiences: [
      {
        title: 'Senior Administrative Assistant',
        company: 'Horizon Industries',
        location: 'Atlanta, GA',
        dates: 'Jan 2016 – Present',
        bullets: [
          'Provided dedicated support to CEO and two VPs, managing 500+ emails per week.',
          'Spearheaded digitization of physical records, reducing retrieval time by 60%.',
          'Onboarded and trained 5 junior administrative staff members.',
          'Coordinated international travel for executive team across 20+ countries annually.',
        ],
      },
      {
        title: 'Administrative Assistant II',
        company: 'SunTrust Advisory',
        location: 'Atlanta, GA',
        dates: 'Aug 2013 – Dec 2015',
        bullets: [
          'Managed confidential Board of Directors meeting materials and minutes.',
          'Oversaw vendor contracts and renewals, achieving 10% cost savings.',
        ],
      },
    ],
    education: [
      { degree: 'B.A. Communications', school: 'Georgia State University', location: 'Atlanta, GA', year: '2013' },
    ],
    skills: 'Executive Support, Concur, SAP, Salesforce, SharePoint, Budget Management, Event Planning, Discretion & Confidentiality',
    certifications: 'Certified Administrative Professional (CAP), 2017',
  },

  // ── Executive ─────────────────────────────────────────────────────────────
  {
    id: 'hr-executive',
    title: 'HR Executive',
    category: 'Executive',
    name: 'Alex Patel',
    email: 'alex.patel@email.com',
    phone: '(555) 456-7890',
    location: 'New York, NY',
    linkedin: 'linkedin.com/in/alexpatel',
    summary:
      'Strategic HR Executive with 15+ years of experience leading people operations for Fortune 500 organizations. Proven track record in talent acquisition, organizational development, employee engagement, and building inclusive cultures that drive business performance.',
    experiences: [
      {
        title: 'Vice President, Human Resources',
        company: 'Pinnacle Global Corp',
        location: 'New York, NY',
        dates: 'Jun 2018 – Present',
        bullets: [
          'Led HR strategy for 8,000-employee global organization across 12 countries.',
          'Reduced voluntary turnover by 18% through redesigned engagement and retention programs.',
          'Oversaw $12M talent acquisition budget, reducing time-to-fill by 25%.',
          'Championed DEI initiatives resulting in 30% increase in underrepresented leadership.',
        ],
      },
      {
        title: 'Director, Human Resources',
        company: 'Nexgen Technologies',
        location: 'Boston, MA',
        dates: 'Feb 2013 – May 2018',
        bullets: [
          'Built HR function from ground up for 1,200-person tech company post-acquisition.',
          'Implemented HRIS system (Workday) for 3 business units, improving data accuracy by 40%.',
          'Negotiated total rewards package revisions saving $2M annually.',
        ],
      },
    ],
    education: [
      { degree: 'M.B.A., Human Resources Management', school: 'Columbia Business School', location: 'New York, NY', year: '2008' },
      { degree: 'B.S. Psychology', school: 'Boston University', location: 'Boston, MA', year: '2006' },
    ],
    skills: 'HR Strategy, Talent Acquisition, Organizational Development, HRIS (Workday, SAP SuccessFactors), DEI, Labor Relations, Executive Coaching, Change Management',
    certifications: 'SHRM-SCP, SPHR',
  },

  {
    id: 'finance-executive',
    title: 'Finance Executive',
    category: 'Executive',
    name: 'Robin Chen',
    email: 'robin.chen@email.com',
    phone: '(555) 567-8901',
    location: 'San Francisco, CA',
    linkedin: 'linkedin.com/in/robinchen',
    summary:
      'Accomplished Finance Executive (CFO/VP Finance) with 18+ years of experience driving financial strategy, P&L management, and capital allocation for high-growth companies. Expertise in M&A, investor relations, and transforming finance functions into strategic business partners.',
    experiences: [
      {
        title: 'Chief Financial Officer',
        company: 'Veritas Software Solutions',
        location: 'San Francisco, CA',
        dates: 'Sep 2017 – Present',
        bullets: [
          'Managed $450M revenue P&L, achieving 23% YoY EBITDA growth.',
          'Led $120M Series C fundraise and two strategic acquisitions totaling $85M.',
          'Reduced DSO from 62 to 41 days by overhauling AR processes.',
          'Built finance team from 8 to 22, implementing FP&A best practices.',
        ],
      },
      {
        title: 'VP Finance',
        company: 'Meridian Capital Group',
        location: 'San Francisco, CA',
        dates: 'Apr 2012 – Aug 2017',
        bullets: [
          'Directed financial planning for $200M investment portfolio.',
          'Implemented zero-based budgeting, reducing SG&A by $4.5M.',
        ],
      },
    ],
    education: [
      { degree: 'M.B.A., Finance', school: 'Wharton School, University of Pennsylvania', location: 'Philadelphia, PA', year: '2006' },
      { degree: 'B.S. Accounting', school: 'UC Berkeley', location: 'Berkeley, CA', year: '2004' },
    ],
    skills: 'Financial Strategy, P&L Management, FP&A, M&A, Capital Markets, GAAP, Investor Relations, NetSuite, Oracle, Board Reporting',
    certifications: 'CPA (Certified Public Accountant)',
  },

  // ── Hourly | Front Line Staff ─────────────────────────────────────────────
  {
    id: 'instrument-supervisor',
    title: 'Instrument Supervisor',
    category: 'Hourly | Front Line Staff',
    name: 'Tyler Brooks',
    email: 'tyler.brooks@email.com',
    phone: '(555) 678-9012',
    location: 'Houston, TX',
    linkedin: '',
    summary:
      'Skilled Instrument Supervisor with 9 years of experience in oil & gas and petrochemical facilities. Expertise in instrumentation installation, calibration, maintenance, and supervising field technicians to ensure safe and reliable operations.',
    experiences: [
      {
        title: 'Instrument Supervisor',
        company: 'Gulf Coast Refinery',
        location: 'Houston, TX',
        dates: 'May 2019 – Present',
        bullets: [
          'Supervised team of 10 instrument technicians on 24/7 rotating shifts.',
          'Reduced instrumentation-related downtime by 35% through preventive maintenance program.',
          'Managed calibration schedules for 2,000+ instruments across three process units.',
          'Ensured compliance with ISA, API, and OSHA standards.',
        ],
      },
      {
        title: 'Instrument Technician II',
        company: 'Bayou Chemical Plant',
        location: 'Pasadena, TX',
        dates: 'Jun 2015 – Apr 2019',
        bullets: [
          'Installed and maintained flow, pressure, temperature, and level instruments.',
          'Troubleshot DCS/PLC control loops, reducing false alarms by 20%.',
        ],
      },
    ],
    education: [
      { degree: 'A.A.S. Industrial Instrumentation Technology', school: 'San Jacinto College', location: 'Pasadena, TX', year: '2015' },
    ],
    skills: 'DCS/PLC Systems, HART Protocol, Loop Calibration, P&ID Reading, Preventive Maintenance, Safety Management, Team Leadership',
    certifications: 'ISA Certified Control Systems Technician (CCST) Level II, OSHA 30-Hour',
  },

  {
    id: 'production-coordinator',
    title: 'Production Coordinator',
    category: 'Hourly | Front Line Staff',
    name: 'Dana Nguyen',
    email: 'dana.nguyen@email.com',
    phone: '(555) 789-0123',
    location: 'Detroit, MI',
    linkedin: 'linkedin.com/in/dananguyen',
    summary:
      'Efficient Production Coordinator with 6 years of experience in manufacturing environments. Skilled in scheduling, inventory management, quality control, and coordinating between operations, logistics, and engineering teams to maintain production targets.',
    experiences: [
      {
        title: 'Production Coordinator',
        company: 'Midwest Auto Components',
        location: 'Detroit, MI',
        dates: 'Jan 2020 – Present',
        bullets: [
          'Coordinated daily production schedules for 3 assembly lines producing 1,200 units/day.',
          'Reduced material shortages by 45% by improving supplier communication protocols.',
          'Tracked KPIs and reported daily OEE metrics to plant management.',
          'Led lean manufacturing workshop that cut cycle time by 12%.',
        ],
      },
      {
        title: 'Production Technician',
        company: 'Precision Parts Inc.',
        location: 'Flint, MI',
        dates: 'Mar 2017 – Dec 2019',
        bullets: [
          'Operated CNC machinery and maintained quality control records.',
          'Trained 8 new technicians on safety protocols and machine operation.',
        ],
      },
    ],
    education: [
      { degree: 'B.S. Operations Management', school: 'Central Michigan University', location: 'Mount Pleasant, MI', year: '2017' },
    ],
    skills: 'Production Scheduling, ERP Systems (SAP), Lean Manufacturing, Quality Control, Inventory Management, 5S, Microsoft Excel',
    certifications: 'Six Sigma Green Belt',
  },

  // ── Management ────────────────────────────────────────────────────────────
  {
    id: 'program-manager',
    title: 'Program Manager',
    category: 'Management',
    name: 'Sam Washington',
    email: 'sam.washington@email.com',
    phone: '(555) 890-1234',
    location: 'Seattle, WA',
    linkedin: 'linkedin.com/in/samwashington',
    summary:
      'Certified Program Manager with 10+ years delivering complex, multi-million-dollar programs in technology and consulting sectors. Expert in aligning cross-functional teams, managing risk, and driving organizational transformation initiatives on time and within budget.',
    experiences: [
      {
        title: 'Senior Program Manager',
        company: 'CloudPath Technologies',
        location: 'Seattle, WA',
        dates: 'Apr 2019 – Present',
        bullets: [
          'Managed a $15M digital transformation program spanning 8 teams across 3 regions.',
          'Achieved on-time delivery for 94% of program milestones over 3 years.',
          'Implemented Agile/Scrum methodology, increasing team velocity by 30%.',
          'Led stakeholder communications for 50+ executive and board-level audiences.',
        ],
      },
      {
        title: 'Program Manager',
        company: 'Deloitte Consulting',
        location: 'Seattle, WA',
        dates: 'Jun 2014 – Mar 2019',
        bullets: [
          'Delivered ERP implementation for Fortune 500 client, $8M, on schedule.',
          'Managed risk register for 12 concurrent work streams, mitigating 3 critical risks.',
        ],
      },
    ],
    education: [
      { degree: 'M.S. Project Management', school: 'University of Washington', location: 'Seattle, WA', year: '2014' },
      { degree: 'B.S. Information Systems', school: 'Washington State University', location: 'Pullman, WA', year: '2012' },
    ],
    skills: 'Program Management, Agile/Scrum, Risk Management, Budget Management, Stakeholder Engagement, MS Project, Jira, Roadmap Planning',
    certifications: 'PMP (Project Management Professional), PMI-ACP',
  },

  {
    id: 'benefits-manager',
    title: 'Benefits Manager',
    category: 'Management',
    name: 'Jamie Foster',
    email: 'jamie.foster@email.com',
    phone: '(555) 901-2345',
    location: 'Minneapolis, MN',
    linkedin: 'linkedin.com/in/jamiefoster',
    summary:
      'Strategic Benefits Manager with 8 years of experience designing, implementing, and managing comprehensive employee benefits programs. Deep expertise in health & welfare plans, retirement programs, leave administration, and vendor management for organizations with 500–5,000 employees.',
    experiences: [
      {
        title: 'Benefits Manager',
        company: 'NorthStar Healthcare Systems',
        location: 'Minneapolis, MN',
        dates: 'Feb 2018 – Present',
        bullets: [
          'Managed annual benefits renewal for 3,200 employees, negotiating 8% cost reduction.',
          'Launched HSA program with 72% employee adoption in first year.',
          "Administered FMLA, ADA, and workers' compensation processes for entire workforce.",
          'Partnered with brokers to benchmark and redesign total rewards package.',
        ],
      },
      {
        title: 'Benefits Specialist',
        company: 'Target Corporation',
        location: 'Minneapolis, MN',
        dates: 'Jul 2015 – Jan 2018',
        bullets: [
          'Processed benefits enrollments, changes, and terminations for 15,000 employees.',
          'Resolved 200+ employee benefit inquiries per month with 98% satisfaction rate.',
        ],
      },
    ],
    education: [
      { degree: 'B.S. Human Resources Management', school: 'University of Minnesota', location: 'Minneapolis, MN', year: '2015' },
    ],
    skills: 'Benefits Administration, ERISA Compliance, Vendor Management, Workday, ADP, COBRA, 401(k) Administration, Open Enrollment, Leave Management',
    certifications: 'SHRM-CP, Certified Employee Benefit Specialist (CEBS)',
  },

  // ── Sales ─────────────────────────────────────────────────────────────────
  {
    id: 'sales-representative',
    title: 'Sales Representative',
    category: 'Sales',
    name: 'Chris Daniels',
    email: 'chris.daniels@email.com',
    phone: '(555) 012-3456',
    location: 'Austin, TX',
    linkedin: 'linkedin.com/in/chrisdaniels',
    summary:
      'High-performing Sales Representative with 5 years of B2B sales experience, consistently exceeding quota by 120%+. Expertise in consultative selling, pipeline development, and building long-term client relationships in SaaS and technology sectors.',
    experiences: [
      {
        title: 'Account Executive',
        company: 'TechBridge SaaS',
        location: 'Austin, TX',
        dates: 'Mar 2021 – Present',
        bullets: [
          'Exceeded annual quota by 127% ($1.9M vs. $1.5M target) in FY2023.',
          'Closed 45 new enterprise accounts averaging $42K ARR.',
          'Reduced average sales cycle from 92 to 67 days through improved discovery process.',
          'Ranked #2 of 28 AEs company-wide for two consecutive years.',
        ],
      },
      {
        title: 'Inside Sales Representative',
        company: 'DataSync Inc.',
        location: 'Austin, TX',
        dates: 'Jan 2019 – Feb 2021',
        bullets: [
          'Generated $800K in new ARR through 120+ outbound calls and emails per day.',
          'Promoted to Senior ISR within 14 months based on performance.',
        ],
      },
    ],
    education: [
      { degree: 'B.B.A. Marketing', school: 'University of Texas at Austin', location: 'Austin, TX', year: '2018' },
    ],
    skills: 'B2B Sales, Salesforce CRM, HubSpot, Consultative Selling, Pipeline Management, Negotiation, Cold Outreach, Outreach.io, LinkedIn Sales Navigator',
    certifications: 'Salesforce Certified Sales Representative',
  },

  {
    id: 'account-manager',
    title: 'Account Manager',
    category: 'Sales',
    name: 'Peyton Morris',
    email: 'peyton.morris@email.com',
    phone: '(555) 123-5678',
    location: 'Boston, MA',
    linkedin: 'linkedin.com/in/peytonmorris',
    summary:
      'Client-focused Account Manager with 7 years of experience managing enterprise accounts ($500K–$5M ARR), driving net revenue retention above 115% through strategic relationship management, upselling, and proactive customer success initiatives.',
    experiences: [
      {
        title: 'Senior Account Manager',
        company: 'Elevate Analytics',
        location: 'Boston, MA',
        dates: 'May 2020 – Present',
        bullets: [
          'Managed portfolio of 35 enterprise accounts with $12M combined ARR.',
          'Achieved 118% net revenue retention in 2023 through expansion and upsell.',
          'Led QBRs for top 15 strategic accounts, improving executive engagement scores by 22%.',
          'Reduced churn from 9% to 4% through early risk identification program.',
        ],
      },
      {
        title: 'Account Manager',
        company: 'Spectrum Digital',
        location: 'Boston, MA',
        dates: 'Aug 2016 – Apr 2020',
        bullets: [
          'Grew book of business from $1.8M to $4.2M over 3 years.',
          'Won "Account Manager of the Year" award (2018 & 2019).',
        ],
      },
    ],
    education: [
      { degree: 'B.S. Business Management', school: 'Northeastern University', location: 'Boston, MA', year: '2016' },
    ],
    skills: 'Account Management, Customer Success, Salesforce, Gainsight, Upsell/Cross-sell, QBR Facilitation, Negotiation, Renewal Management, Executive Relationships',
    certifications: '',
  },

  // ── Technology ────────────────────────────────────────────────────────────
  {
    id: 'software-engineer',
    title: 'Software Engineer',
    category: 'Technology',
    name: 'Avery Kim',
    email: 'avery.kim@email.com',
    phone: '(555) 234-6789',
    location: 'San Francisco, CA',
    linkedin: 'linkedin.com/in/averykim',
    summary:
      'Full-stack Software Engineer with 6 years of experience building scalable web applications and microservices. Proficient in React, Node.js, Python, and AWS. Passionate about clean architecture, performance optimization, and mentoring junior engineers.',
    experiences: [
      {
        title: 'Senior Software Engineer',
        company: 'Stripe',
        location: 'San Francisco, CA',
        dates: 'Jul 2021 – Present',
        bullets: [
          'Designed and shipped payment reconciliation microservice handling $2B+ transactions/month.',
          'Reduced API p99 latency by 40% through caching layer and query optimization.',
          'Led migration of 3 legacy services from monolith to event-driven architecture (Kafka).',
          'Mentored 4 junior engineers through code reviews and weekly 1:1s.',
        ],
      },
      {
        title: 'Software Engineer',
        company: 'Lyft',
        location: 'San Francisco, CA',
        dates: 'Jun 2018 – Jun 2021',
        bullets: [
          'Built real-time driver earnings dashboard used by 1M+ drivers.',
          'Shipped 12 A/B tests improving driver app engagement by 18% collectively.',
        ],
      },
    ],
    education: [
      { degree: 'B.S. Computer Science', school: 'UC San Diego', location: 'La Jolla, CA', year: '2018' },
    ],
    skills: 'React, TypeScript, Node.js, Python, PostgreSQL, Redis, Kafka, AWS (EC2, Lambda, S3), Docker, Kubernetes, Git, REST APIs, GraphQL',
    certifications: 'AWS Certified Solutions Architect – Associate',
  },

  {
    id: 'data-analyst',
    title: 'Data Analyst',
    category: 'Technology',
    name: 'Quinn Rodriguez',
    email: 'quinn.rodriguez@email.com',
    phone: '(555) 345-7890',
    location: 'Chicago, IL',
    linkedin: 'linkedin.com/in/quinnrodriguez',
    summary:
      'Data Analyst with 4 years of experience transforming complex datasets into actionable business insights. Proficient in SQL, Python, and Tableau. Experienced partnering with product, marketing, and operations teams to drive data-informed decisions.',
    experiences: [
      {
        title: 'Data Analyst II',
        company: 'Grubhub',
        location: 'Chicago, IL',
        dates: 'Sep 2021 – Present',
        bullets: [
          'Built Tableau dashboards tracking $500M+ GMV, reducing exec reporting time by 70%.',
          'Identified $3.2M in operational waste through delivery route analysis.',
          'Automated weekly cohort analysis via Python scripts, saving 12 analyst-hours/week.',
          'Partnered with Growth team to design A/B tests increasing order frequency by 8%.',
        ],
      },
      {
        title: 'Junior Data Analyst',
        company: 'Accenture',
        location: 'Chicago, IL',
        dates: 'Jun 2019 – Aug 2021',
        bullets: [
          'Wrote 50+ SQL queries to extract insights from 500M+ row data warehouse.',
          'Developed customer segmentation model improving campaign ROI by 25%.',
        ],
      },
    ],
    education: [
      { degree: 'B.S. Statistics', school: 'University of Illinois', location: 'Urbana-Champaign, IL', year: '2019' },
    ],
    skills: 'SQL, Python (Pandas, NumPy), Tableau, Looker, Excel, BigQuery, Snowflake, A/B Testing, Statistical Modeling, ETL',
    certifications: 'Google Data Analytics Professional Certificate, Tableau Desktop Specialist',
  },

  // ── Healthcare ────────────────────────────────────────────────────────────
  {
    id: 'registered-nurse',
    title: 'Registered Nurse',
    category: 'Healthcare',
    name: 'Skyler Thompson',
    email: 'skyler.thompson@email.com',
    phone: '(555) 456-8901',
    location: 'Nashville, TN',
    linkedin: '',
    summary:
      'Compassionate Registered Nurse with 7 years of experience in medical-surgical and ICU settings. Skilled in patient assessment, care planning, critical thinking, and patient/family education. Committed to evidence-based practice and delivering exceptional patient outcomes.',
    experiences: [
      {
        title: 'RN – ICU',
        company: 'Vanderbilt University Medical Center',
        location: 'Nashville, TN',
        dates: 'Mar 2019 – Present',
        bullets: [
          'Provided critical care for 12-bed ICU managing ventilated, post-surgical, and septic patients.',
          'Reduced central line-associated bloodstream infections (CLABSI) by 30% as unit champion.',
          'Precepted 6 new graduate nurses, guiding them through 12-week orientation programs.',
          'Participated in rapid response team, responding to 15+ codes monthly.',
        ],
      },
      {
        title: 'RN – Medical-Surgical',
        company: 'Saint Thomas Hospital',
        location: 'Nashville, TN',
        dates: 'May 2016 – Feb 2019',
        bullets: [
          'Managed care for 5–7 patients per shift on 36-bed M/S unit.',
          'Achieved 94th percentile patient satisfaction scores consistently.',
        ],
      },
    ],
    education: [
      { degree: 'B.S. Nursing (BSN)', school: 'Belmont University', location: 'Nashville, TN', year: '2016' },
    ],
    skills: 'Critical Care, IV Therapy, Ventilator Management, Epic EHR, Patient Assessment, ACLS, BLS, Medication Administration, Patient Education',
    certifications: 'RN License (TN), CCRN (Critical Care Registered Nurse), ACLS, BLS',
  },

  {
    id: 'healthcare-administrator',
    title: 'Healthcare Administrator',
    category: 'Healthcare',
    name: 'Blake Sanders',
    email: 'blake.sanders@email.com',
    phone: '(555) 567-9012',
    location: 'Phoenix, AZ',
    linkedin: 'linkedin.com/in/blakesanders',
    summary:
      'Healthcare Administrator with 12 years of experience overseeing operations for hospitals and outpatient clinics. Expertise in regulatory compliance, budget management, quality improvement, and leading interdisciplinary teams to deliver patient-centered care.',
    experiences: [
      {
        title: 'Director of Operations',
        company: 'Banner Health',
        location: 'Phoenix, AZ',
        dates: 'Jan 2018 – Present',
        bullets: [
          'Oversaw daily operations for 250-bed hospital with $180M annual operating budget.',
          'Led Joint Commission accreditation process, achieving zero deficiencies.',
          'Implemented patient flow improvements reducing average LOS from 4.8 to 3.9 days.',
          'Managed interdisciplinary leadership team of 12 department heads.',
        ],
      },
      {
        title: 'Operations Manager',
        company: 'Dignity Health',
        location: 'Scottsdale, AZ',
        dates: 'Mar 2012 – Dec 2017',
        bullets: [
          'Managed 5 outpatient clinics with combined $30M revenue and 120 staff.',
          'Reduced patient no-show rate from 18% to 9% through reminder protocol improvements.',
        ],
      },
    ],
    education: [
      { degree: 'M.H.A. Healthcare Administration', school: 'Arizona State University', location: 'Tempe, AZ', year: '2012' },
      { degree: 'B.S. Biology', school: 'University of Arizona', location: 'Tucson, AZ', year: '2010' },
    ],
    skills: 'Healthcare Operations, Regulatory Compliance, Budget Management, Quality Improvement, Epic, LEAN, Patient Safety, Staff Leadership',
    certifications: 'Fellow, American College of Healthcare Executives (FACHE)',
  },

  // ── Education ─────────────────────────────────────────────────────────────
  {
    id: 'teacher',
    title: 'Teacher',
    category: 'Education',
    name: 'Reese Murphy',
    email: 'reese.murphy@email.com',
    phone: '(555) 678-0123',
    location: 'Denver, CO',
    linkedin: '',
    summary:
      'Dedicated High School English Teacher with 8 years of experience creating engaging, standards-aligned curriculum for diverse learners. Skilled in differentiated instruction, student-centered learning, and data-driven approaches to improve academic achievement.',
    experiences: [
      {
        title: 'English Teacher, Grades 9–12',
        company: 'Denver Public Schools',
        location: 'Denver, CO',
        dates: 'Aug 2016 – Present',
        bullets: [
          'Designed and delivered curriculum for AP Language & Composition and 10th Grade English.',
          'Increased AP exam pass rate from 58% to 79% over 3 years.',
          'Served as Department Chair, coordinating 8 English faculty members.',
          'Implemented 1:1 writing conferencing model, improving essay scores by 2+ letter grades for struggling students.',
        ],
      },
      {
        title: 'Student Teacher / Substitute',
        company: 'Jefferson County Schools',
        location: 'Lakewood, CO',
        dates: 'Jan 2016 – May 2016',
        bullets: [
          'Completed 16-week student teaching placement in 9th and 11th grade English.',
          'Received "Exceptional" rating from cooperating teacher and university supervisor.',
        ],
      },
    ],
    education: [
      { degree: 'M.A.T. Secondary Education, English', school: 'University of Denver', location: 'Denver, CO', year: '2016' },
      { degree: 'B.A. English Literature', school: 'Colorado State University', location: 'Fort Collins, CO', year: '2014' },
    ],
    skills: 'Curriculum Development, Differentiated Instruction, AP Curriculum, Google Classroom, Canvas LMS, Data Analysis, Classroom Management, IEP Collaboration',
    certifications: 'Colorado Initial Teacher License – Secondary English (6–12)',
  },

  {
    id: 'school-counselor',
    title: 'School Counselor',
    category: 'Education',
    name: 'Parker Evans',
    email: 'parker.evans@email.com',
    phone: '(555) 789-1234',
    location: 'Portland, OR',
    linkedin: 'linkedin.com/in/parkerevans',
    summary:
      'Empathetic and results-oriented School Counselor with 6 years of experience supporting K–12 students in academic, social-emotional, and college/career development. Skilled in crisis intervention, individual and group counseling, and developing data-driven counseling programs.',
    experiences: [
      {
        title: 'High School Counselor',
        company: 'Portland Public Schools',
        location: 'Portland, OR',
        dates: 'Sep 2018 – Present',
        bullets: [
          'Supported caseload of 350 students in grades 9–12 with academic and personal counseling.',
          'Increased 4-year college enrollment from 41% to 58% through college access programming.',
          'Led weekly social-emotional learning groups for at-risk youth (12 students per cohort).',
          'Coordinated crisis response team, managing 25+ crisis interventions annually.',
        ],
      },
      {
        title: 'Elementary School Counselor',
        company: 'Beaverton School District',
        location: 'Beaverton, OR',
        dates: 'Aug 2017 – Jun 2018',
        bullets: [
          'Provided individual and small group counseling for 400 K–5 students.',
          'Implemented school-wide PBIS program reducing disciplinary referrals by 28%.',
        ],
      },
    ],
    education: [
      { degree: 'M.S. School Counseling', school: 'Portland State University', location: 'Portland, OR', year: '2017' },
      { degree: 'B.A. Psychology', school: 'University of Oregon', location: 'Eugene, OR', year: '2015' },
    ],
    skills: 'Individual Counseling, Group Counseling, Crisis Intervention, College Advising, PBIS, Multi-Tiered Systems of Support (MTSS), Naviance, Social-Emotional Learning',
    certifications: 'Oregon School Counselor License, NCC (Nationally Certified Counselor)',
  },
]
