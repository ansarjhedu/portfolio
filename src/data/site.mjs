import { shopifyThemesBadge } from './shopify-projects.mjs';

export const site = {
  name: 'Muhammad Ansar',
  initials: 'MA',
  role: 'Full-stack Developer',
  headline: 'Full-stack developer for SaaS and web apps.',
  intro: 'I build SaaS products, content platforms, and web tools from the interface through the API and data layer.',
  email: 'ansarjhedu@gmail.com',
  siteUrl: '',
  location: 'Pakistan',
  timezone: '',
  resumeUrl: '',
  cvUrl: '/downloads/muhammad-ansar-cv.pdf',
  availability: 'Open to remote roles and international projects',
  githubUrl: 'https://github.com/ansarjhedu',
  linkedinUrl: 'https://www.linkedin.com/in/ansar-jhedu/',
  portrait: {
    src: '/assets/profile/muhammad-ansar.jpg',
    width: 896,
    height: 1195,
    alt: 'Muhammad Ansar, full-stack developer, wearing a dark suit outdoors.',
  },
  degree: 'Bachelor’s degree in Information Technology (in progress)',
  university: 'University of Education, Lahore',
  educationPeriod: '2023–2027 · Expected completion April/May 2027',
  isPlaceholder: true,
};

export { projects } from './projects.mjs';

export const experience = [
  {
    title: 'Associate Web Developer',
    organization: 'Encoders Studio',
    dates: 'Mar 1, 2026 – Present',
    location: 'Lahore, Pakistan · On-site',
    summary: 'Develop client websites and storefront features across WordPress and Shopify, turning publishing and product requirements into reusable templates and practical editing controls.',
    responsibilities: [
      'Build reusable Shopify page, product, and collection templates around content and catalog requirements.',
      'Create Shopify publishing workflows with metafield-driven categories, filtered article listings, and editor-controlled content ordering.',
      'Build Shopify product configuration with variant-specific color and finish options, conditional inputs, and customer preferences preserved in cart and order details.',
      'Develop and update WordPress website pages and content layouts for consulting, product-supply, insurance, and local-service clients.',
    ],
    source: 'https://www.linkedin.com/in/ansar-jhedu/',
    sourceLabel: 'LinkedIn profile',
  },
  {
    title: 'Web Development Intern',
    organization: 'Encoders Studio',
    dates: 'Dec 1, 2025 – Mar 1, 2026',
    location: 'Lahore, Pakistan · On-site',
    summary: 'Supported WordPress and Shopify website development while building practical experience with CMS and storefront workflows.',
    tasks: [
      'Built and updated website pages, storefront sections, and CMS content.',
      'Assisted with theme templates, navigation, and responsive styling.',
      'Checked page layouts and storefront changes on desktop and mobile.',
    ],
    source: 'https://www.linkedin.com/in/ansar-jhedu/',
    sourceLabel: 'LinkedIn profile',
  },
  {
    title: 'Freelance Web Developer',
    organization: 'Local client',
    dates: 'Jan–Feb 2025',
    location: 'Lahore, Pakistan',
    summary: 'Developed PetFood, a MERN storefront with a product catalog, cart, customer orders, and seller tools for products and order management.',
    source: 'https://github.com/ansarjhedu/portfolio/blob/53fcbae135abf15b1b565b1afad6c8dd62bf6c92/src/App.jsx#L60-L74',
    sourceLabel: 'Project and role history',
  },
];

export const services = [
  {
    slug: 'saas-development',
    resumeUrl: '/downloads/muhammad-ansar-full-stack-developer-resume.pdf',
    resumeLabel: 'Full Stack Developer',
    title: 'MERN & SaaS development',
    shortTitle: 'Web apps & SaaS',
    summary: 'Build a product workflow from the React interface to the API and database.',
    icon: 'layers',
    lead: 'Turn a defined product need into a working application with clear interface states, backend responsibilities, and a practical handoff.',
    deliverables: ['Product workflow and implementation scope', 'React interface and Express API', 'MongoDB data model and integrations', 'Release checks and development handoff'],
    process: [
      { title: 'Define the workflow', body: 'Agree on the user, the task, and the behaviors that make the work complete.' },
      { title: 'Build and review', body: 'Work through the interface, API, and data model in reviewable stages.' },
      { title: 'Verify and hand over', body: 'Review the agreed checks and document how the application is run and maintained.' },
    ],
    faq: [
      { question: 'Can the work start with one feature?', answer: 'A defined feature or workflow can form the first scope. The brief should identify the existing application, dependencies, and acceptance checks.' },
      { question: 'What should an initial project brief include?', answer: 'Share who the product serves, the workflow to build, any existing code, and the timing or constraints that matter.' },
    ],
    keywords: ['MERN stack development', 'SaaS development', 'React and Node.js development'],
  },
  {
    slug: 'shopify-development',
    resumeUrl: '/downloads/muhammad-ansar-shopify-developer-resume.pdf',
    resumeLabel: 'Shopify Developer',
    title: 'Shopify development',
    shortTitle: 'Shopify stores',
    badge: shopifyThemesBadge,
    summary: 'Customize Shopify themes, product options, and how your team publishes content.',
    icon: 'shopping-bag',
    lead: 'Shopify theme development for the products you sell and the content your team maintains, from collection templates and product variant controls to pages driven by metafields.',
    deliverables: ['Storefront and product page scope', 'Theme sections and customization', 'Responsive product and navigation states', 'Editing guide and launch checklist'],
    process: [
      { title: 'Review the store', body: 'Understand the catalog, current theme, editing workflow, and the changes you need.' },
      { title: 'Implement the storefront', body: 'Develop reusable sections and review product behavior across screen sizes.' },
      { title: 'Prepare the launch', body: 'Complete the agreed store checks and walk through routine theme updates.' },
    ],
    faq: [
      { question: 'Can an existing theme be customized?', answer: 'The scope can begin with your existing theme. Share the theme, store link, and the specific changes you want to review.' },
      { question: 'What do you need from the store owner?', answer: 'The initial brief should include the product catalog, content, brand assets, store access requirements, and any apps involved in the requested workflow.' },
    ],
    keywords: ['Shopify development', 'Shopify theme customization', 'Shopify storefront development'],
  },
  {
    slug: 'wordpress-development',
    resumeUrl: '/downloads/muhammad-ansar-cms-developer-resume.pdf',
    resumeLabel: 'CMS Developer',
    title: 'WordPress development',
    shortTitle: 'WordPress websites',
    summary: 'Build a website with reusable pages and an editing workflow your team understands.',
    icon: 'layout-template',
    lead: 'Create or improve a WordPress website around a clear content structure, consistent pages, and a practical publishing handoff.',
    deliverables: ['Content structure and page scope', 'Reusable templates and sections', 'Responsive pages and content workflows', 'Publishing guide and launch checklist'],
    process: [
      { title: 'Map the content', body: 'Identify the pages, recurring sections, and the changes your team makes most often.' },
      { title: 'Build reusable pages', body: 'Develop the agreed templates and review them with representative content.' },
      { title: 'Hand over publishing', body: 'Check the core journeys and explain how to add, edit, and publish the content.' },
    ],
    faq: [
      { question: 'Can an existing WordPress site be improved?', answer: 'An existing site can provide the starting point. Share its link, current setup, and the pages or editing tasks you want to improve.' },
      { question: 'Can the team update the site after launch?', answer: 'The scope can include reusable content sections and a walkthrough of the publishing tasks your team needs to perform.' },
    ],
    keywords: ['WordPress website development', 'WordPress development services', 'CMS development'],
  },
  {
    slug: 'application-development',
    resumeUrl: '/downloads/muhammad-ansar-application-developer-resume.pdf',
    resumeLabel: 'Application Developer',
    title: 'Mobile & desktop applications',
    shortTitle: 'Mobile & desktop apps',
    summary: 'Shape software around the tasks people need to complete on their devices.',
    icon: 'smartphone',
    lead: 'Develop an application workflow around its users, device requirements, and the deployment constraints of the project.',
    deliverables: ['Workflow and platform requirements', 'Interface states and application implementation', 'Integration and device behavior scope', 'Release checks and maintenance handoff'],
    process: [
      { title: 'Understand the task', body: 'Map the user journey and identify the device capabilities and constraints that affect it.' },
      { title: 'Choose and implement', body: 'Select a suitable stack for the agreed requirements and develop the core workflow.' },
      { title: 'Review on the platform', body: 'Check the agreed device behaviors and document release and maintenance steps.' },
    ],
    faq: [
      { question: 'Which development stack will the project use?', answer: 'The stack follows the application requirements. Platform capabilities, existing code, deployment, and maintenance needs should inform that choice.' },
      { question: 'Can mobile and desktop share a workflow?', answer: 'The brief can cover a shared workflow. The implementation plan should explain which behavior is shared and which parts adapt to each platform.' },
    ],
    keywords: ['Mobile application development', 'Desktop application development', 'Application development'],
  },
];

export const capabilities = [
  { title: 'Full-stack development', icon: 'code-xml', description: 'Product interfaces, APIs, and data models for web applications and SaaS workflows.', items: ['React', 'Next.js', 'TypeScript', 'JavaScript', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS'] },
  { title: 'CMS & commerce', icon: 'store', description: 'Editable websites and storefronts, with reusable templates and controls for content and product options.', items: ['WordPress', 'Shopify', 'CMS development', 'Theme customization', 'Page metafields', 'Product variants'] },
  { title: 'Applications & tooling', icon: 'devices', description: 'Android and desktop applications, browser tools, and the services that support their workflows.', items: ['Android', 'Kotlin', 'Python', 'Rust', 'Tauri', 'Chrome Extensions', 'Socket.IO', 'Vite'] },
];
