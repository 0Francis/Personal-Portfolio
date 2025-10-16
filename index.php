<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Francis Kamau | Software Engineer & AI Enthusiast</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="assets/css/styles.css">
    <link href="https://unpkg.com/aos@2.3.1/dist/aos.css" rel="stylesheet">
    <script src="https://unpkg.com/aos@2.3.1/dist/aos.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/feather-icons/dist/feather.min.js"></script>
    <script src="https://unpkg.com/feather-icons"></script>
 </head>
<body class="bg-gray-50 font-sans antialiased">
    <!-- Navigation -->
    <nav class="bg-white shadow-sm sticky top-0 z-50">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex justify-between h-16">
                <div class="flex items-center">
                    <span class="text-xl font-bold gradient-text">Francis Kamau</span>
                </div>
                <div class="hidden md:flex items-center space-x-8">
                    <a href="#about" class="text-gray-700 hover:text-blue-600 transition">About</a>
                    <a href="#skills" class="text-gray-700 hover:text-blue-600 transition">Skills</a>
                    <a href="#projects" class="text-gray-700 hover:text-blue-600 transition">Projects</a>
                    <a href="#experience" class="text-gray-700 hover:text-blue-600 transition">Experience</a>
                    <a href="#contact" class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition">Contact</a>
                </div>
                <div class="md:hidden flex items-center">
                    <button id="menu-btn" class="text-gray-700">
                        <i data-feather="menu"></i>
                    </button>
                </div>
            </div>
        </div>
        <!-- Mobile menu -->
        <div id="mobile-menu" class="hidden md:hidden bg-white pb-4 px-4 shadow-lg">
            <div class="flex flex-col space-y-3">
                <a href="#about" class="text-gray-700 hover:text-blue-600 transition">About</a>
                <a href="#skills" class="text-gray-700 hover:text-blue-600 transition">Skills</a>
                <a href="#projects" class="text-gray-700 hover:text-blue-600 transition">Projects</a>
                <a href="#experience" class="text-gray-700 hover:text-blue-600 transition">Experience</a>
                <a href="#contact" class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition">Contact</a>
            </div>
        </div>
    </nav>

    <!-- Hero Section -->
    <section class="py-20 bg-gradient-to-r from-blue-50 to-purple-50">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex flex-col md:flex-row items-center">
                <div class="md:w-1/2 mb-10 md:mb-0" data-aos="fade-right">
                    <h1 class="text-4xl md:text-5xl font-bold text-gray-800 mb-4">Hi, I'm <span class="gradient-text">Francis Kamau</span></h1>
                    <h2 class="text-2xl md:text-3xl text-gray-600 mb-6">Software Engineer & AI Enthusiast</h2>
                    <p class="text-gray-600 mb-8 max-w-lg">
                        Passionate about leveraging technology, AI, and data to create impactful real-world solutions.
                    </p>
                    <div class="flex space-x-4">
                        <a href="#contact" class="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 transition">Get In Touch</a>
                        <a href="#projects" class="border border-blue-600 text-blue-600 px-6 py-3 rounded-md hover:bg-blue-50 transition">View Projects</a>
                    </div>
                </div>
                <div class="md:w-1/2 flex justify-center" data-aos="fade-left">
                    <div class="relative">
                        <div class="w-64 h-64 md:w-80 md:h-80 bg-blue-100 rounded-full flex items-center justify-center overflow-hidden">
                            <img src="assets/Wainaina Francis Kamau.JPG" alt="Francis Kamau" class="w-full h-full object-cover">
                        </div>
                        <div class="absolute -bottom-4 -right-4 bg-white p-4 rounded-lg shadow-md">
                            <div class="flex items-center">
                                <div class="bg-blue-100 p-2 rounded-full mr-2">
                                    <i data-feather="code" class="text-blue-600 w-5 h-5"></i>
                                </div>
                                <span class="text-sm font-medium">Building Solutions</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- About Section -->
    <section id="about" class="py-20 bg-white">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="text-center mb-16" data-aos="fade-up">
                <h2 class="text-3xl font-bold text-gray-800 mb-4">About Me</h2>
                <div class="w-20 h-1 bg-gradient-to-r from-blue-500 to-purple-500 mx-auto"></div>
            </div>
            <div class="flex flex-col md:flex-row items-center">
                <div class="md:w-1/2 mb-10 md:mb-0" data-aos="fade-right">
                    <img src="assets/images/calm.webp" alt="Working" class="rounded-lg shadow-lg w-full" alt="Working Image">
                </div>
                <div class="md:w-1/2 md:pl-12" data-aos="fade-left">
                    <h3 class="text-2xl font-semibold text-gray-800 mb-4">Professional Summary</h3>
                    <p class="text-gray-600 mb-6">
                        Aspiring Software Engineer and AI & Data Enthusiast with a solid foundation in Python, Java, C++, SQL, and web development. 
                        Experienced in system design, database management, and AI prototyping through academic projects and hackathons.
                    </p>
                    <p class="text-gray-600 mb-6">
                        Skilled in data analysis, problem-solving, and collaborative teamwork, with proven leadership as Partnerships Director at 
                        Strathmore Business Club. Currently pursuing a Bachelor's in Business Information Technology at Strathmore University.
                    </p>
                    <div class="grid grid-cols-2 gap-4">
                        <div class="flex items-center">
                            <i data-feather="map-pin" class="text-blue-500 mr-2"></i>
                            <span class="text-gray-700">Nairobi, Kenya</span>
                        </div>
                        <div class="flex items-center">
                            <i data-feather="book" class="text-blue-500 mr-2"></i>
                            <span class="text-gray-700">Strathmore University</span>
                        </div>
                        <div class="flex items-center">
                            <i data-feather="briefcase" class="text-blue-500 mr-2"></i>
                            <span class="text-gray-700">Software Engineer</span>
                        </div>
                        <div class="flex items-center">
                            <i data-feather="award" class="text-blue-500 mr-2"></i>
                            <span class="text-gray-700">Multiple Certifications</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Skills Section -->
    <section id="skills" class="py-20 bg-gray-50">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="text-center mb-16" data-aos="fade-up">
                <h2 class="text-3xl font-bold text-gray-800 mb-4">Skills & Expertise</h2>
                <div class="w-20 h-1 bg-gradient-to-r from-blue-500 to-purple-500 mx-auto"></div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <!-- Programming Languages -->
                <div class="bg-white p-6 rounded-lg shadow-sm" data-aos="fade-up" data-aos-delay="100">
                    <div class="flex items-center mb-4">
                        <div class="bg-blue-100 p-2 rounded-full mr-4">
                            <i data-feather="code" class="text-blue-600"></i>
                        </div>
                        <h3 class="text-xl font-semibold text-gray-800">Programming</h3>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <span class="skill-pill bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">Python</span>
                        <span class="skill-pill bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">Java</span>
                        <span class="skill-pill bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">C++</span>
                        <span class="skill-pill bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">Swift</span>
                        <span class="skill-pill bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">SQL</span>
                    </div>
                </div>
                
                <!-- Web Development -->
                <div class="bg-white p-6 rounded-lg shadow-sm" data-aos="fade-up" data-aos-delay="200">
                    <div class="flex items-center mb-4">
                        <div class="bg-purple-100 p-2 rounded-full mr-4">
                            <i data-feather="globe" class="text-purple-600"></i>
                        </div>
                        <h3 class="text-xl font-semibold text-gray-800">Web Development</h3>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <span class="skill-pill bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm">HTML</span>
                        <span class="skill-pill bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm">CSS</span>
                        <span class="skill-pill bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm">JavaScript</span>
                        <span class="skill-pill bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm">Tailwind</span>
                    </div>
                </div>
                
                <!-- Databases -->
                <div class="bg-white p-6 rounded-lg shadow-sm" data-aos="fade-up" data-aos-delay="300">
                    <div class="flex items-center mb-4">
                        <div class="bg-green-100 p-2 rounded-full mr-4">
                            <i data-feather="database" class="text-green-600"></i>
                        </div>
                        <h3 class="text-xl font-semibold text-gray-800">Databases</h3>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <span class="skill-pill bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">PostgreSQL</span>
                        <span class="skill-pill bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">Schema Design</span>
                        <span class="skill-pill bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">Query Optimization</span>
                        <span class="skill-pill bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">Data Validation</span>
                    </div>
                </div>
                
                <!-- Tools -->
                <div class="bg-white p-6 rounded-lg shadow-sm" data-aos="fade-up" data-aos-delay="400">
                    <div class="flex items-center mb-4">
                        <div class="bg-yellow-100 p-2 rounded-full mr-4">
                            <i data-feather="tool" class="text-yellow-600"></i>
                        </div>
                        <h3 class="text-xl font-semibold text-gray-800">Tools</h3>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <span class="skill-pill bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm">Git/GitHub</span>
                        <span class="skill-pill bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm">Matplotlib</span>
                        <span class="skill-pill bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm">Microsoft Office</span>
                        <span class="skill-pill bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm">Google Workspace</span>
                    </div>
                </div>
                
                <!-- Networking -->
                <div class="bg-white p-6 rounded-lg shadow-sm" data-aos="fade-up" data-aos-delay="500">
                    <div class="flex items-center mb-4">
                        <div class="bg-red-100 p-2 rounded-full mr-4">
                            <i data-feather="cpu" class="text-red-600"></i>
                        </div>
                        <h3 class="text-xl font-semibold text-gray-800">Networking</h3>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <span class="skill-pill bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm">CCNA</span>
                        <span class="skill-pill bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm">Windows Apps</span>
                        <span class="skill-pill bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm">Linux (Ubuntu)</span>
                        <span class="skill-pill bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm">Kali Linux</span>
                    </div>
                </div>
                
                <!-- Certifications -->
                <div class="bg-white p-6 rounded-lg shadow-sm" data-aos="fade-up" data-aos-delay="600">
                    <div class="flex items-center mb-4">
                        <div class="bg-indigo-100 p-2 rounded-full mr-4">
                            <i data-feather="award" class="text-indigo-600"></i>
                        </div>
                        <h3 class="text-xl font-semibold text-gray-800">Certifications</h3>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <span class="skill-pill bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm">Python Fundamentals</span>
                        <span class="skill-pill bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm">Advent of Cyber</span>
                        <span class="skill-pill bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm">iOS App Design</span>
                        <span class="skill-pill bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm">CCNA (Ongoing)</span>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Projects Section -->
    <section id="projects" class="py-20 bg-white">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="text-center mb-16" data-aos="fade-up">
                <h2 class="text-3xl font-bold text-gray-800 mb-4">Featured Projects</h2>
                <div class="w-20 h-1 bg-gradient-to-r from-blue-500 to-purple-500 mx-auto"></div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <!-- BARQATA -->
                <div class="project-card bg-white rounded-lg overflow-hidden shadow-md border border-gray-100" data-aos="fade-up" data-aos-delay="100">
                    <img src="assets/images/barqata.jpeg" alt="BARQATA" class="w-full h-48 object-cover">
                    <div class="p-6">
                        <div class="flex items-center mb-2">
                            <i data-feather="sun" class="text-yellow-500 mr-2"></i>
                            <h3 class="text-xl font-semibold text-gray-800">BARQATA</h3>
                        </div>
                        <p class="text-gray-600 mb-4">Solar-powered micro-enterprise hubs for farming communities in Kenya's ASAL regions.</p>
                        <div class="flex flex-wrap gap-2 mb-4">
                            <span class="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">Clean Energy</span>
                            <span class="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">Agriculture</span>
                            <span class="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs">System Design</span>
                        </div>
                        <div class="flex items-center text-sm text-gray-500">
                            <i data-feather="calendar" class="mr-1 w-4 h-4"></i>
                            <span>2025 - Present</span>
                        </div>
                    </div>
                </div>
                
                <!-- Stawi Hub & Mwangaza AI -->
                <div class="project-card bg-white rounded-lg overflow-hidden shadow-md border border-gray-100" data-aos="fade-up" data-aos-delay="200">
                    <img src="assets/images/stawi hub.jpeg" alt="Stawi Hub & Mwangaza AI" class="w-full h-48 object-cover">
                    <div class="p-6">
                        <div class="flex items-center mb-2">
                            <i data-feather="message-square" class="text-purple-500 mr-2"></i>
                            <h3 class="text-xl font-semibold text-gray-800">Stawi Hub & Mwangaza AI</h3>
                        </div>
                        <p class="text-gray-600 mb-4">Waste-analysis chatbot using AWS Bedrock and prompt engineering.</p>
                        <div class="flex flex-wrap gap-2 mb-4">
                            <span class="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs">AI</span>
                            <span class="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">Sustainability</span>
                            <span class="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">AWS</span>
                        </div>
                        <div class="flex items-center text-sm text-gray-500">
                            <i data-feather="calendar" class="mr-1 w-4 h-4"></i>
                            <span>March 2024 - April 2024</span>
                        </div>
                    </div>
                </div>
                
                <!-- iOS App Development -->
                <div class="project-card bg-white rounded-lg overflow-hidden shadow-md border border-gray-100" data-aos="fade-up" data-aos-delay="300">
                    <img src="assets/images/rentmate.png" alt="iOS App Development" class="w-full h-48 object-cover">
                    <div class="p-6">
                        <div class="flex items-center mb-2">
                            <i data-feather="smartphone" class="text-blue-500 mr-2"></i>
                            <h3 class="text-xl font-semibold text-gray-800">iOS Property Management</h3>
                        </div>
                        <p class="text-gray-600 mb-4">Prototype iOS application for property owners and tenants to manage rental units.</p>
                        <div class="flex flex-wrap gap-2 mb-4">
                            <span class="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">iOS</span>
                            <span class="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs">Swift</span>
                            <span class="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">Real Estate</span>
                        </div>
                        <div class="flex items-center text-sm text-gray-500">
                            <i data-feather="calendar" class="mr-1 w-4 h-4"></i>
                            <span>Ongoing</span>
                        </div>
                    </div>
                </div>
                
                <!-- Student Activity Management System -->
                <div class="project-card bg-white rounded-lg overflow-hidden shadow-md border border-gray-100" data-aos="fade-up" data-aos-delay="400">
                    <img src="assets/images/students.jpg" alt="Student Activity Management System" class="w-full h-48 object-cover">
                    <div class="p-6">
                        <div class="flex items-center mb-2">
                            <i data-feather="users" class="text-green-500 mr-2"></i>
                            <h3 class="text-xl font-semibold text-gray-800">Student Management System</h3>
                        </div>
                        <p class="text-gray-600 mb-4">C++ system for student enrolment based on capacity and ratio constraints.</p>
                        <div class="flex flex-wrap gap-2 mb-4">
                            <span class="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">C++</span>
                            <span class="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs">File Handling</span>
                            <span class="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">Data Validation</span>
                        </div>
                        <div class="flex items-center text-sm text-gray-500">
                            <i data-feather="calendar" class="mr-1 w-4 h-4"></i>
                            <span>June 2024</span>
                        </div>
                    </div>
                </div>
                
                <!-- Prison Database System -->
                <div class="project-card bg-white rounded-lg overflow-hidden shadow-md border border-gray-100" data-aos="fade-up" data-aos-delay="500">
                    <img src="assets/images/prison.jpeg" alt="Prison Database System" class="w-full h-48 object-cover">
                    <div class="p-6">
                        <div class="flex items-center mb-2">
                            <i data-feather="database" class="text-red-500 mr-2"></i>
                            <h3 class="text-xl font-semibold text-gray-800">Prison Database System</h3>
                        </div>
                        <p class="text-gray-600 mb-4">PostgreSQL database for inmate record management with optimized queries.</p>
                        <div class="flex flex-wrap gap-2 mb-4">
                            <span class="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">PostgreSQL</span>
                            <span class="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">Schema Design</span>
                            <span class="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs">Query Optimization</span>
                        </div>
                        <div class="flex items-center text-sm text-gray-500">
                            <i data-feather="calendar" class="mr-1 w-4 h-4"></i>
                            <span>July 2024</span>
                        </div>
                    </div>
                </div>
                
                <!-- More Projects -->
                <div class="project-card bg-white rounded-lg overflow-hidden shadow-md border border-gray-100 flex flex-col justify-center items-center" data-aos="fade-up" data-aos-delay="600">
                    <div class="p-6 text-center">
                        <div class="bg-blue-50 p-4 rounded-full inline-block mb-4">
                            <i data-feather="plus" class="text-blue-600 w-8 h-8"></i>
                        </div>
                        <h3 class="text-xl font-semibold text-gray-800 mb-2">More Projects</h3>
                        <p class="text-gray-600 mb-4">Check out my GitHub for more projects and code samples.</p>
                        <a href="https://github.com" target="_blank" class="inline-flex items-center text-blue-600 hover:text-blue-800">
                            <i data-feather="github" class="mr-2"></i>
                            View GitHub
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Experience Section -->
    <section id="experience" class="py-20 bg-gray-50">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="text-center mb-16" data-aos="fade-up">
                <h2 class="text-3xl font-bold text-gray-800 mb-4">Work Experience</h2>
                <div class="w-20 h-1 bg-gradient-to-r from-blue-500 to-purple-500 mx-auto"></div>
            </div>
            <div class="max-w-3xl mx-auto">
                <!-- BARQATA -->
                <div class="mb-12" data-aos="fade-up">
                    <div class="flex items-start">
                        <div class="bg-blue-100 p-3 rounded-full mr-4">
                            <i data-feather="sun" class="text-blue-600"></i>
                        </div>
                        <div>
                            <h3 class="text-xl font-semibold text-gray-800">Co-founder & Lead Software Architect</h3>
                            <p class="text-gray-600 mb-2">BARQATA | 2025 - Present</p>
                            <ul class="list-disc pl-5 text-gray-600 space-y-2">
                                <li>Building a clean-energy venture providing solar-powered micro-enterprise hubs for farming communities</li>
                                <li>Leading the design of digital systems integrating irrigation, cold storage, processing, and farmer access to markets</li>
                                <li>Project aims to reduce post-harvest losses, increase farmer incomes, and strengthen climate resilience</li>
                            </ul>
                        </div>
                    </div>
                </div>
                
                <!-- Partnerships Director -->
                <div class="mb-12" data-aos="fade-up" data-aos-delay="100">
                    <div class="flex items-start">
                        <div class="bg-purple-100 p-3 rounded-full mr-4">
                            <i data-feather="users" class="text-purple-600"></i>
                        </div>
                        <div>
                            <h3 class="text-xl font-semibold text-gray-800">Partnerships Director</h3>
                            <p class="text-gray-600 mb-2">Strathmore Business Club | April 2025 - Present</p>
                            <ul class="list-disc pl-5 text-gray-600 space-y-2">
                                <li>Built and maintained partnerships with corporate partners, alumni, and student organizations</li>
                                <li>Secured 3+ sponsorship agreements for events, increasing funding by 20%</li>
                            </ul>
                        </div>
                    </div>
                </div>
                
                <!-- Finance Committee Member -->
                <div class="mb-12" data-aos="fade-up" data-aos-delay="200">
                    <div class="flex items-start">
                        <div class="bg-green-100 p-3 rounded-full mr-4">
                            <i data-feather="dollar-sign" class="text-green-600"></i>
                        </div>
                        <div>
                            <h3 class="text-xl font-semibold text-gray-800">Finance Committee Member</h3>
                            <p class="text-gray-600 mb-2">Strathmore Computer Engineering Association | January 2025 - March 2025</p>
                            <ul class="list-disc pl-5 text-gray-600 space-y-2">
                                <li>Supported financial planning and reporting for tech events, seminars, and showcases</li>
                                <li>Assisted in securing KES 30,000+ in organized for events</li>
                            </ul>
                        </div>
                    </div>
                </div>
                
                <!-- Volunteer -->
                <div data-aos="fade-up" data-aos-delay="300">
                    <div class="flex items-start">
                        <div class="bg-yellow-100 p-3 rounded-full mr-4">
                            <i data-feather="heart" class="text-yellow-600"></i>
                        </div>
                        <div>
                            <h3 class="text-xl font-semibold text-gray-800">Volunteer</h3>
                            <p class="text-gray-600 mb-2">Familia Ya Ufariji Children's Home | 2 months</p>
                            <ul class="list-disc pl-5 text-gray-600 space-y-2">
                                <li>Supported social work, tutoring, and child rehabilitation programs</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Education Section -->
    <section class="py-20 bg-white">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="text-center mb-16" data-aos="fade-up">
                <h2 class="text-3xl font-bold text-gray-800 mb-4">Education</h2>
                <div class="w-20 h-1 bg-gradient-to-r from-blue-500 to-purple-500 mx-auto"></div>
            </div>
            <div class="max-w-3xl mx-auto">
                <div class="relative">
                    <!-- Timeline Item -->
                    <div class="timeline-item relative pl-12 pb-12">
                        <div class="absolute left-0 top-0 bg-blue-500 rounded-full h-8 w-8 flex items-center justify-center">
                            <i data-feather="book" class="text-white"></i>
                        </div>
                        <h3 class="text-xl font-semibold text-gray-800 mb-1">Bachelor of Science in Business Information Technology</h3>
                        <p class="text-gray-600 mb-2">Strathmore University, Nairobi | Expected Graduation: 2028</p>
                    </div>
                    
                    <!-- Timeline Item -->
                    <div class="timeline-item relative pl-12 pb-12">
                        <div class="absolute left-0 top-0 bg-purple-500 rounded-full h-8 w-8 flex items-center justify-center">
                            <i data-feather="award" class="text-white"></i>
                        </div>
                        <h3 class="text-xl font-semibold text-gray-800 mb-1">Technical Certifications</h3>
                        <ul class="list-disc pl-5 text-gray-600 space-y-1">
                            <li>Python Fundamentals & Essential Libraries</li>
                            <li>Advent of Cyber (2024)</li>
                            <li>iOS App Design & Development (Ongoing)</li>
                            <li>CCNA – Introduction to Networking (Ongoing)</li>
                        </ul>
                    </div>
                    
                    <!-- Timeline Item -->
                    <div class="timeline-item relative pl-12">
                        <div class="absolute left-0 top-0 bg-green-500 rounded-full h-8 w-8 flex items-center justify-center">
                            <i data-feather="users" class="text-white"></i>
                        </div>
                        <h3 class="text-xl font-semibold text-gray-800 mb-1">Memberships</h3>
                        <div class="flex flex-wrap gap-2">
                            <span class="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm">Strathmore Google Developer Group</span>
                            <span class="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm">Japanese Club</span>
                            <span class="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm">AWS Kenya User Group</span>
                            <span class="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm">Strathmore Choral Club</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Contact Section -->
    <section id="contact" class="py-20 bg-gradient-to-r from-blue-50 to-purple-50">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="text-center mb-16" data-aos="fade-up">
                <h2 class="text-3xl font-bold text-gray-800 mb-4">Get In Touch</h2>
                <div class="w-20 h-1 bg-gradient-to-r from-blue-500 to-purple-500 mx-auto"></div>
            </div>
            <div class="flex flex-col md:flex-row">
                <div class="md:w-1/2 mb-10 md:mb-0 md:pr-8" data-aos="fade-right">
                    <h3 class="text-2xl font-semibold text-gray-800 mb-6">Contact Information</h3>
                    <div class="space-y-6">
                        <div class="flex items-start">
                            <div class="bg-white p-3 rounded-full shadow-sm mr-4">
                                <i data-feather="mail" class="text-blue-600"></i>
                            </div>
                            <div>
                                <h4 class="font-medium text-gray-800">Email</h4>
                                <a href="mailto:167431518+0Francis@users.noreply.github.com" class="text-gray-600 hover:text-blue-600 transition">167431518+0Francis@users.noreply.github.com</a>
                            </div>
                        </div>
                        <div class="flex items-start">
                            <div class="bg-white p-3 rounded-full shadow-sm mr-4">
                                <i data-feather="phone" class="text-blue-600"></i>
                            </div>
                            <div>
                                <h4 class="font-medium text-gray-800">Phone</h4>
                                <a href="tel:[removed]" class="text-gray-600 hover:text-blue-600 transition">[removed]</a>
                            </div>
                        </div>
                        <div class="flex items-start">
                            <div class="bg-white p-3 rounded-full shadow-sm mr-4">
                                <i data-feather="linkedin" class="text-blue-600"></i>
                            </div>
                            <div>
                                <h4 class="font-medium text-gray-800">LinkedIn</h4>
                                <a href="https://linkedin.com" target="_blank" class="text-gray-600 hover:text-blue-600 transition">linkedin.com/in/franciskamau</a>
                            </div>
                        </div>
                        <div class="flex items-start">
                            <div class="bg-white p-3 rounded-full shadow-sm mr-4">
                                <i data-feather="github" class="text-blue-600"></i>
                            </div>
                            <div>
                                <h4 class="font-medium text-gray-800">GitHub</h4>
                                <a href="https://github.com" target="_blank" class="text-gray-600 hover:text-blue-600 transition">github.com/franciskamau</a>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="md:w-1/2" data-aos="fade-left">
                    <h3 class="text-2xl font-semibold text-gray-800 mb-6">Send Me a Message</h3>
                    <form class="space-y-6">
                        <div>
                            <label for="name" class="block text-gray-700 mb-2">Name</label>
                            <input type="text" id="name" class="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                        </div>
                        <div>
                            <label for="email" class="block text-gray-700 mb-2">Email</label>
                            <input type="email" id="email" class="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                        </div>
                        <div>
                            <label for="subject" class="block text-gray-700 mb-2">Subject</label>
                            <input type="text" id="subject" class="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                        </div>
                        <div>
                            <label for="message" class="block text-gray-700 mb-2">Message</label>
                            <textarea id="message" rows="4" class="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"></textarea>
                        </div>
                        <button type="submit" class="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 transition w-full">Send Message</button>
                    </form>
                </div>
            </div>
        </div>
    </section>

    <!-- Footer -->
    <footer class="bg-gray-800 text-white py-12">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex flex-col md:flex-row justify-between items-center">
                <div class="mb-6 md:mb-0">
                    <span class="text-xl font-bold gradient-text">Francis Kamau</span>
                    <p class="text-gray-400 mt-2">Software Engineer & AI Enthusiast</p>
                </div>
                <div class="flex space-x-6">
                    <a href="mailto:167431518+0Francis@users.noreply.github.com" class="text-gray-400 hover:text-white transition">
                        <i data-feather="mail"></i>
                    </a>
                    <a href="tel:[removed]" class="text-gray-400 hover:text-white transition">
                        <i data-feather="phone"></i>
                    </a>
                    <a href="https://www.linkedin.com/in/francis-wainaina-188550304" target="_blank" class="text-gray-400 hover:text-white transition">
                        <i data-feather="linkedin"></i>
                    </a>
                    <a href="https://github.com/0Francis" target="_blank" class="text-gray-400 hover:text-white transition">
                        <i data-feather="github"></i>
                    </a>
                </div>
            </div>
            <div class="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
                <p>&copy; 2024 Francis Kamau. All rights reserved.</p>
            </div>
        </div>
    </footer>

<script src="assets/js/script.js"></script>

</body>
</html>
