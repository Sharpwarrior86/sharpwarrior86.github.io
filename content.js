// ─────────────────────────────────────────────────────────────
//  EVERYTHING PERSONAL LIVES HERE. Edit this file, nothing else.
//  Facts come from the resume. Leave a url empty to hide its link.
// ─────────────────────────────────────────────────────────────
window.CONTENT = {
  name: "Prabhanjay Singh",
  email: "prabhu860s@gmail.com",
  links: [
    { label: "LinkedIn", url: "https://www.linkedin.com/in/prabhanjaysingh" },
    { label: "GitHub", url: "https://github.com/Sharpwarrior86" }
  ],

  // What the neural network learns to draw. A new line in the text is written as \n. "phone" is the version for narrow screens
  field: { word: "Prabhanjay\nSingh", phone: "Prabh\nanjay\nSingh", bye: "Say hi" },
  role: "I teach machines to read and predict. AI and ML engineer, M.Tech student, founder of ChessPe.",

  // From chesspe.com. Add or remove rows in facts freely
  chesspe: {
    url: "https://chesspe.com",
    intro: "I founded ChessPe, one place to find, run and learn from chess tournaments in India.",
    facts: [
      { k: "The problem", v: "Most chess tournaments in India still run on WhatsApp groups, spreadsheets and paper forms." },
      { k: "For players", v: "Find an event, pay by UPI and follow live pairings. Then photograph a paper score sheet, see where the game turned, and practise puzzles made from your own mistakes." },
      { k: "For organisers", v: "Entries, payments, check-in, Swiss pairings, results and certificates, with tools for academies and schools too." },
      { k: "Where it is now", v: "Live, with tournaments already run on it. Incorporated in Varanasi in September 2026 and recognised as a startup by DPIIT, Government of India." }
    ]
  },

  // demo picks the live experiment on the cover: "chase" | "words" | "boost" | "symptoms" | "classify" | "descend" | "diffuse" | "explore"
  projects: [
    { title: "Invoice follow-up agent", when: "May 2026", demo: "chase", url: "https://github.com/Sharpwarrior86/Finance-agent",
      text: "Finds overdue invoices and writes each follow-up email with Google Gemini. The tone gets firmer as the days pass, and after 30 days it hands the case to a person. It only sends real emails when told to, and logs every one.", stack: ["Python", "LangGraph", "Gemini", "FastAPI", "React"] },
    { title: "News analytics pipeline", when: "Feb to May 2024", demo: "words", url: "",
      text: "Sorts financial news into positive, negative or neutral with pretrained language models, with no manual processing. Reworked MySQL workflows cut registration time by 40%. It took on 200+ users and raised engagement by 20%.", stack: ["NLP", "LLMs", "MySQL"] },
    { title: "Crop yield prediction", when: "Sept to Dec 2025", demo: "boost", url: "",
      text: "A decision support system for farming. It predicts crop yields from soil and environmental data, then turns the results into dashboards for planning.", stack: ["Python", "scikit-learn", "Random Forest", "Gradient Boosting"] },
    { title: "Early symptom classifier", when: "Sept to Dec 2025", demo: "symptoms", url: "",
      text: "Reads a description of symptoms and flags possible disease indicators early. Built to be interpretable and to protect patient data.", stack: ["NLP", "Tokenization", "Classification"] }
  ],

  paper: { title: "News Data Classification using Natural Language Processing and Large Language Models", by: "Prabhanjay Singh and Gurpreet Kour", where: "IJARIIT, Vol. 10, Issue 3, May 2024", url: "" },

  skills: [
    { k: "Programming", v: "Python, C++, SQL" },
    { k: "AI and ML", v: "Scikit-learn, Pandas, NumPy, SciPy, deep learning, NLP, LLMs" },
    { k: "Cloud", v: "AWS: EC2, S3, IAM, VPC, CloudWatch, Lambda, RDS, Route 53" },
    { k: "Data", v: "MySQL, preprocessing, feature engineering, model evaluation and tuning" },
    { k: "Reporting", v: "Matplotlib, Seaborn, dashboards, BI reporting, workflow automation" },
    { k: "Tools", v: "Git, GitHub, VS Code, AWS CLI, Microsoft Office" }
  ],

  // Each step is a shelf the ball rolls down. "now: true" is where you are today; later steps are drawn dashed.
  journey: [
    { when: "May 2024", title: "First paper", text: "Classifying news with language models, in IJARIIT." },
    { when: "June 2024", title: "B.Tech", text: "Computer Science and Engineering, SRM University. CGPA 8.58." },
    { when: "Since 2024", title: "AWS Cloud Club", text: "Director of Events at Bennett University." },
    { when: "Late 2025", title: "Two ML builds", text: "Crop yields and early symptoms." },
    { when: "Spring 2026", title: "AWS certified", text: "Cloud Practitioner, then AI Practitioner." },
    { when: "Sept 2026", title: "ChessPe", text: "My startup, incorporated in Varanasi." },
    { when: "Today", title: "M.Tech in AI", text: "Bennett University. CGPA 8.09.", now: true },
    { when: "2027", title: "Graduation", text: "M.Tech expected." }
  ],

  // image: optional, e.g. "certs/aws.jpg" shows the real certificate
  certificates: [
    { title: "AWS Certified AI Practitioner", issuer: "Amazon Web Services", date: "Apr 2026 to Apr 2029", url: "https://cp.certmetrics.com/amazon/en/public/verify/credential/d1223a17d57148ceb14ab64dfbc87671", image: "" },
    { title: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services", date: "Mar 2026 to Mar 2029", url: "https://cp.certmetrics.com/amazon/en/public/verify/credential/54e82aee992f42c5a0bace75e0daf037", image: "" },
    { title: "Python for Data Science, AI and Development", issuer: "Coursera", date: "2024", url: "", image: "" },
    { title: "Introduction to Machine Learning on AWS", issuer: "Coursera", date: "2024", url: "", image: "" },
    { title: "Cloud Computing and Distributed Systems", issuer: "NPTEL", date: "2024", url: "", image: "" }
  ]
};
