import React, { useState } from "react";
import axios from "axios";
import { Sparkles, Plus, Trash2, Upload } from "lucide-react";
import "./ResumeBuilder.css";

const initialResumeState = {
  personal: {
    fullName: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    github: "",
    portfolio: "",
    photo: "",
    summary: "",
  },
  education: [{ college: "", degree: "", year: "", gpa: "" }],
  experience: [{ company: "", role: "", duration: "", description: "" }],
  skills: [""],
  projects: [{ title: "", techStack: "", description: "", link: "" }],
  certifications: [{ name: "", issuer: "", year: "" }],
  achievements: [""],
  languages: [""],
  interests: [""],
  customSections: [{ heading: "", content: "" }],
};

export default function ResumeBuilder() {
  const [resume, setResume] = useState(initialResumeState);
  const [isGenerating, setIsGenerating] = useState(false);

  const handlePersonalChange = (field, value) => {
    setResume((prev) => ({
      ...prev,
      personal: { ...prev.personal, [field]: value },
    }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        handlePersonalChange("photo", reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleArrayChange = (section, index, field, value) => {
    setResume((prev) => {
      const updated = [...prev[section]];
      if (typeof updated[index] === "object") {
        updated[index] = { ...updated[index], [field]: value };
      } else {
        updated[index] = value;
      }
      return { ...prev, [section]: updated };
    });
  };

  const addItem = (section, template) => {
    setResume((prev) => ({
      ...prev,
      [section]: [...prev[section], template],
    }));
  };

  const removeItem = (section, index) => {
    setResume((prev) => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== index),
    }));
  };

  const generateAISummary = async () => {
    if (!resume.personal.fullName) {
      alert("Please enter your name first.");
      return;
    }
    setIsGenerating(true);
    try {
      const res = await axios.post("http://localhost:5000/api/ai/generate-summary", {
        fullName: resume.personal.fullName,
        skills: resume.skills,
        experience: resume.experience,
      });
      handlePersonalChange("summary", res.data.summary);
    } catch (err) {
      console.error("AI Generation Error:", err);
      alert("Could not generate the summary. Please check the server connection.");
    } finally {
      setIsGenerating(false);
    }
  };

  // --- Resume scoring (0-100) ---
  const computeScore = (r) => {
    // Weights (sum 100): personal 15, summary 15, experience 25, education 15, skills 15, projects 10, extras 5
    let score = 0;
    // Personal: name + email + phone + location + (linkedin or github) + photo
    const personal = r.personal || {};
    let personalCount = 0;
    if (personal.fullName) personalCount += 1;
    if (personal.email) personalCount += 1;
    if (personal.phone) personalCount += 1;
    if (personal.location) personalCount += 1;
    if (personal.linkedin || personal.github) personalCount += 1;
    if (personal.photo) personalCount += 1; // max 6
    score += (personalCount / 6) * 15;

    // Summary
    score += (r.personal.summary && r.personal.summary.trim().length > 40 ? 1 : (r.personal.summary ? 0.5 : 0)) * 15;

    // Experience: proportion of filled experience items
    const expFilled = r.experience.filter((e) => e.company || e.role || e.description).length;
    const expTotal = Math.max(1, r.experience.length);
    score += (Math.min(expFilled, expTotal) / expTotal) * 25;

    // Education
    const eduFilled = r.education.filter((e) => e.college || e.degree).length;
    const eduTotal = Math.max(1, r.education.length);
    score += (eduFilled / eduTotal) * 15;

    // Skills
    const skillsCount = r.skills.filter((s) => s && s.trim()).length;
    score += Math.min(skillsCount, 15) / 15 * 15; // up to full 15

    // Projects
    const projCount = r.projects.filter((p) => p.title && p.title.trim()).length;
    score += Math.min(projCount, 3) / 3 * 10; // up to full 10

    // Extras
    const extrasCount = (r.certifications.filter((c) => c.name && c.name.trim()).length
      + r.achievements.filter((a) => a && a.trim()).length
      + r.languages.filter((l) => l && l.trim()).length
      + r.interests.filter((i) => i && i.trim()).length);
    score += Math.min(extrasCount, 5) / 5 * 5;

    return Math.round(Math.min(100, score));
  };

  const exportToPDF = () => {
    // Open printable window with preview panel content and trigger print (user can save as PDF)
    const preview = document.querySelector('.preview-panel');
    if (!preview) return alert('Preview not available yet.');
    const win = window.open('', '_blank', 'width=900,height=800');
    const html = `
      <html>
        <head>
          <title>${resume.personal.fullName || 'Resume'}</title>
          <style>
            body{font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding:24px; color:#111827}
            .preview-name{font-size:28px; font-weight:700}
            .preview-meta{color:#374151; margin-bottom:12px}
            .preview-section{margin-top:18px}
            .preview-title{color:#4f46e5; font-weight:700; letter-spacing:0.08em; margin-bottom:8px}
          </style>
        </head>
        <body>
          ${preview.innerHTML}
          <script>window.onload = () => { setTimeout(()=>{ window.print(); }, 200); };</script>
        </body>
      </html>`;
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const hasExperience = resume.experience.some((item) => item.company || item.role || item.description);
  const hasSkills = resume.skills.some((skill) => skill.trim());
  const hasProjects = resume.projects.some((project) => project.title.trim());
  const hasCertifications = resume.certifications.some((item) => item.name.trim());
  const hasAchievements = resume.achievements.some((item) => item.trim());
  const hasLanguages = resume.languages.some((item) => item.trim());
  const hasInterests = resume.interests.some((item) => item.trim());

  return (
    <div className="resume-app">
      <div className="resume-grid">
        <div className="form-panel">
          <section className="section-block">
            <div className="section-header">
              <div>
                <h2 className="section-title">Personal Information</h2>
                <p>Update your profile, contact details, and summary for a strong first impression.</p>
              </div>
              <button className="button" type="button" onClick={generateAISummary} disabled={isGenerating}>
                <Sparkles size={16} />
                {isGenerating ? "Generating..." : "AI Summary"}
              </button>
            </div>

            <div className="inline-file">
              {resume.personal.photo ? (
                <img src={resume.personal.photo} alt="Profile" className="avatar-preview" />
              ) : (
                <div className="avatar-preview" style={{ display: "grid", placeItems: "center", background: "#eef2ff", color: "#475569" }}>
                  <Upload size={22} />
                </div>
              )}
              <input className="file-input" type="file" accept="image/*" onChange={handlePhotoUpload} />
            </div>

            <div className="control-grid">
              <input
                className="control-input"
                type="text"
                placeholder="Full Name"
                value={resume.personal.fullName}
                onChange={(e) => handlePersonalChange("fullName", e.target.value)}
              />
              <input
                className="control-input"
                type="email"
                placeholder="Email"
                value={resume.personal.email}
                onChange={(e) => handlePersonalChange("email", e.target.value)}
              />
              <input
                className="control-input"
                type="text"
                placeholder="Phone"
                value={resume.personal.phone}
                onChange={(e) => handlePersonalChange("phone", e.target.value)}
              />
              <input
                className="control-input"
                type="text"
                placeholder="Location"
                value={resume.personal.location}
                onChange={(e) => handlePersonalChange("location", e.target.value)}
              />
              <input
                className="control-input"
                type="text"
                placeholder="LinkedIn URL"
                value={resume.personal.linkedin}
                onChange={(e) => handlePersonalChange("linkedin", e.target.value)}
              />
              <input
                className="control-input"
                type="text"
                placeholder="GitHub URL"
                value={resume.personal.github}
                onChange={(e) => handlePersonalChange("github", e.target.value)}
              />
            </div>

            <div className="control-grid-full">
              <textarea
                className="control-textarea"
                placeholder="Write a brief professional summary..."
                value={resume.personal.summary}
                onChange={(e) => handlePersonalChange("summary", e.target.value)}
              />
            </div>
          </section>

          <section className="section-block">
            <div className="section-header">
              <div>
                <h2 className="section-title">Education</h2>
                <p>Include your degrees, institutions, and duration.</p>
              </div>
              <button className="button-secondary add-button" type="button" onClick={() => addItem("education", { college: "", degree: "", year: "", gpa: "" })}>
                <Plus size={16} /> Add
              </button>
            </div>
            {resume.education.map((edu, idx) => (
              <div key={idx} className="card-block">
                <button className="remove-button" type="button" onClick={() => removeItem("education", idx)}>
                  <Trash2 size={16} />
                </button>
                <div className="field-row">
                  <input
                    className="control-input"
                    type="text"
                    placeholder="College / Institution"
                    value={edu.college}
                    onChange={(e) => handleArrayChange("education", idx, "college", e.target.value)}
                  />
                  <input
                    className="control-input"
                    type="text"
                    placeholder="Degree"
                    value={edu.degree}
                    onChange={(e) => handleArrayChange("education", idx, "degree", e.target.value)}
                  />
                </div>
                <div className="field-row">
                  <input
                    className="control-input"
                    type="text"
                    placeholder="Years (e.g. 2020 - 2024)"
                    value={edu.year}
                    onChange={(e) => handleArrayChange("education", idx, "year", e.target.value)}
                  />
                  <input
                    className="control-input"
                    type="text"
                    placeholder="GPA / Score"
                    value={edu.gpa}
                    onChange={(e) => handleArrayChange("education", idx, "gpa", e.target.value)}
                  />
                </div>
              </div>
            ))}
          </section>

          <section className="section-block">
            <div className="section-header">
              <div>
                <h2 className="section-title">Experience</h2>
                <p>Share your key roles, responsibilities, and outcomes.</p>
              </div>
              <button className="button-secondary add-button" type="button" onClick={() => addItem("experience", { company: "", role: "", duration: "", description: "" })}>
                <Plus size={16} /> Add
              </button>
            </div>
            {resume.experience.map((exp, idx) => (
              <div key={idx} className="card-block">
                <button className="remove-button" type="button" onClick={() => removeItem("experience", idx)}>
                  <Trash2 size={16} />
                </button>
                <div className="field-row">
                  <input
                    className="control-input"
                    type="text"
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) => handleArrayChange("experience", idx, "company", e.target.value)}
                  />
                  <input
                    className="control-input"
                    type="text"
                    placeholder="Role"
                    value={exp.role}
                    onChange={(e) => handleArrayChange("experience", idx, "role", e.target.value)}
                  />
                </div>
                <div className="field-row">
                  <input
                    className="control-input"
                    type="text"
                    placeholder="Duration"
                    value={exp.duration}
                    onChange={(e) => handleArrayChange("experience", idx, "duration", e.target.value)}
                  />
                  <textarea
                    className="control-textarea"
                    placeholder="Description"
                    value={exp.description}
                    onChange={(e) => handleArrayChange("experience", idx, "description", e.target.value)}
                  />
                </div>
              </div>
            ))}
          </section>

          <section className="section-block">
            <div className="section-header">
              <div>
                <h2 className="section-title">Skills</h2>
                <p>List your strongest and most relevant skills.</p>
              </div>
              <button className="button-secondary add-button" type="button" onClick={() => addItem("skills", "") }>
                <Plus size={16} /> Add
              </button>
            </div>
            <div className="control-grid-full">
              {resume.skills.map((skill, idx) => (
                <div key={idx} className="card-block" style={{ padding: "16px" }}>
                  <button className="remove-button" type="button" onClick={() => removeItem("skills", idx)}>
                    <Trash2 size={16} />
                  </button>
                  <input
                    className="control-input"
                    type="text"
                    placeholder="Skill"
                    value={skill}
                    onChange={(e) => handleArrayChange("skills", idx, null, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="section-block">
            <div className="section-header">
              <div>
                <h2 className="section-title">Projects</h2>
                <p>Highlight your best work with concise descriptions.</p>
              </div>
              <button className="button-secondary add-button" type="button" onClick={() => addItem("projects", { title: "", techStack: "", description: "", link: "" })}>
                <Plus size={16} /> Add
              </button>
            </div>
            {resume.projects.map((project, idx) => (
              <div key={idx} className="card-block">
                <button className="remove-button" type="button" onClick={() => removeItem("projects", idx)}>
                  <Trash2 size={16} />
                </button>
                <div className="field-row">
                  <input
                    className="control-input"
                    type="text"
                    placeholder="Project Title"
                    value={project.title}
                    onChange={(e) => handleArrayChange("projects", idx, "title", e.target.value)}
                  />
                  <input
                    className="control-input"
                    type="text"
                    placeholder="Tech Stack"
                    value={project.techStack}
                    onChange={(e) => handleArrayChange("projects", idx, "techStack", e.target.value)}
                  />
                </div>
                <input
                  className="control-input"
                  type="text"
                  placeholder="Project Link"
                  value={project.link}
                  onChange={(e) => handleArrayChange("projects", idx, "link", e.target.value)}
                />
                <textarea
                  className="control-textarea"
                  placeholder="Description"
                  value={project.description}
                  onChange={(e) => handleArrayChange("projects", idx, "description", e.target.value)}
                />
              </div>
            ))}
          </section>

          <section className="section-block">
            <div className="section-header">
              <div>
                <h2 className="section-title">Certifications & Extras</h2>
                <p>Optional highlights such as certifications, achievements, languages, and interests.</p>
              </div>
            </div>
            <div className="control-grid-full">
              <div className="card-block" style={{ padding: "18px" }}>
                <label className="control-label">Certifications</label>
                {resume.certifications.map((cert, idx) => (
                  <div key={idx} className="field-row" style={{ marginBottom: "12px", alignItems: "flex-start" }}>
                    <input
                      className="control-input"
                      type="text"
                      placeholder="Name"
                      value={cert.name}
                      onChange={(e) => handleArrayChange("certifications", idx, "name", e.target.value)}
                    />
                    <input
                      className="control-input"
                      type="text"
                      placeholder="Issuer"
                      value={cert.issuer}
                      onChange={(e) => handleArrayChange("certifications", idx, "issuer", e.target.value)}
                    />
                    <input
                      className="control-input"
                      type="text"
                      placeholder="Year"
                      value={cert.year}
                      onChange={(e) => handleArrayChange("certifications", idx, "year", e.target.value)}
                    />
                    <button className="remove-button" type="button" onClick={() => removeItem("certifications", idx)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <button className="button-secondary add-button" type="button" onClick={() => addItem("certifications", { name: "", issuer: "", year: "" })}>
                  <Plus size={16} /> Add Certification
                </button>
              </div>

              <div className="card-block" style={{ padding: "18px" }}>
                <label className="control-label">Achievements</label>
                {resume.achievements.map((achievement, idx) => (
                  <div key={idx} className="field-row" style={{ marginBottom: "12px" }}>
                    <input
                      className="control-input"
                      type="text"
                      placeholder="Achievement"
                      value={achievement}
                      onChange={(e) => handleArrayChange("achievements", idx, null, e.target.value)}
                    />
                    <button className="remove-button" type="button" onClick={() => removeItem("achievements", idx)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <button className="button-secondary add-button" type="button" onClick={() => addItem("achievements", "") }>
                  <Plus size={16} /> Add Achievement
                </button>
              </div>

              <div className="card-block" style={{ padding: "18px" }}>
                <label className="control-label">Languages</label>
                {resume.languages.map((language, idx) => (
                  <div key={idx} className="field-row" style={{ marginBottom: "12px" }}>
                    <input
                      className="control-input"
                      type="text"
                      placeholder="Language"
                      value={language}
                      onChange={(e) => handleArrayChange("languages", idx, null, e.target.value)}
                    />
                    <button className="remove-button" type="button" onClick={() => removeItem("languages", idx)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <button className="button-secondary add-button" type="button" onClick={() => addItem("languages", "") }>
                  <Plus size={16} /> Add Language
                </button>
              </div>

              <div className="card-block" style={{ padding: "18px" }}>
                <label className="control-label">Interests</label>
                {resume.interests.map((interest, idx) => (
                  <div key={idx} className="field-row" style={{ marginBottom: "12px" }}>
                    <input
                      className="control-input"
                      type="text"
                      placeholder="Interest"
                      value={interest}
                      onChange={(e) => handleArrayChange("interests", idx, null, e.target.value)}
                    />
                    <button className="remove-button" type="button" onClick={() => removeItem("interests", idx)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <button className="button-secondary add-button" type="button" onClick={() => addItem("interests", "") }>
                  <Plus size={16} /> Add Interest
                </button>
              </div>
            </div>
          </section>
        </div>

        <div className="preview-panel">
          <div className="preview-header">
            <div>
              <h1 className="preview-name">{resume.personal.fullName || "Your Name"}</h1>
              <div className="preview-meta">
                {resume.personal.email && <span>{resume.personal.email}</span>}
                {resume.personal.phone && <span>{resume.personal.email ? " • " : ""}{resume.personal.phone}</span>}
                {resume.personal.location && <span>{(resume.personal.email || resume.personal.phone) ? " • " : ""}{resume.personal.location}</span>}
                <br />
                {resume.personal.linkedin && <a href={resume.personal.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}
                {resume.personal.github && <span>{resume.personal.linkedin ? " • " : ""}<a href={resume.personal.github} target="_blank" rel="noreferrer">GitHub</a></span>}
              </div>
            </div>
            <div style={{display: 'flex', gap: 12, alignItems: 'center'}}>
              {resume.personal.photo && <img className="preview-avatar" src={resume.personal.photo} alt="Avatar" />}
              <div style={{display:'flex', flexDirection:'column', alignItems:'flex-end', gap:8}}>
                <div style={{display:'flex', alignItems:'center', gap:8}}>
                  <div className={`score-badge ${computeScore(resume) >= 70 ? 'score-pass' : 'score-fail'}`}>
                    {computeScore(resume)} / 100
                  </div>
                  <button className="button-ghost" type="button" onClick={exportToPDF}>Export PDF</button>
                </div>
                <div style={{fontSize:12, color:'#6b7280'}}>{computeScore(resume) >= 70 ? 'Likely selected for interview' : 'Needs improvement for interviews'}</div>
              </div>
            </div>
          </div>

          <div className="preview-grid">
            {resume.personal.summary && (
              <section className="preview-section">
                <div className="preview-title">Professional Summary</div>
                <p className="preview-text">{resume.personal.summary}</p>
              </section>
            )}

            {resume.education.some((edu) => edu.college || edu.degree) && (
              <section className="preview-section">
                <div className="preview-title">Education</div>
                {resume.education.map((edu, idx) => (
                  (edu.college || edu.degree) ? (
                    <div key={idx} className="preview-item">
                      <div className="preview-item-left">
                        <span className="preview-item-title">{edu.college || "Institution"}</span>
                        <span className="preview-item-subtitle">{edu.degree}</span>
                      </div>
                      <span>{edu.year}</span>
                    </div>
                  ) : null
                ))}
              </section>
            )}

            {hasExperience && (
              <section className="preview-section">
                <div className="preview-title">Experience</div>
                {resume.experience.map((exp, idx) => (
                  (exp.company || exp.role) ? (
                    <div key={idx} className="preview-item">
                      <div className="preview-item-left">
                        <span className="preview-item-title">{exp.role || "Role"} @ {exp.company || "Company"}</span>
                        <span className="preview-item-subtitle">{exp.description}</span>
                      </div>
                      <span>{exp.duration}</span>
                    </div>
                  ) : null
                ))}
              </section>
            )}

            {hasSkills && (
              <section className="preview-section">
                <div className="preview-title">Skills</div>
                <div className="preview-pill-list">
                  {resume.skills.filter((skill) => skill.trim()).map((skill, idx) => (
                    <span key={idx} className="preview-pill">{skill}</span>
                  ))}
                </div>
              </section>
            )}

            {hasProjects && (
              <section className="preview-section">
                <div className="preview-title">Projects</div>
                {resume.projects.map((project, idx) => (
                  project.title ? (
                    <div key={idx} className="preview-item">
                      <div className="preview-item-left">
                        <span className="preview-item-title">{project.title}</span>
                        <span className="preview-item-subtitle">{project.description}</span>
                      </div>
                      <span>{project.techStack}</span>
                    </div>
                  ) : null
                ))}
              </section>
            )}

            {(hasCertifications || hasAchievements || hasLanguages || hasInterests) && (
              <section className="preview-section">
                <div className="preview-title">Extras</div>
                <div className="preview-grid">
                  {hasCertifications && (
                    <div>
                      <p className="preview-item-title">Certifications</p>
                      {resume.certifications.filter((cert) => cert.name.trim()).map((cert, idx) => (
                        <div key={idx} className="preview-snippet">{cert.name} • {cert.issuer}{cert.year ? ` (${cert.year})` : ""}</div>
                      ))}
                    </div>
                  )}
                  {hasAchievements && (
                    <div>
                      <p className="preview-item-title">Achievements</p>
                      {resume.achievements.filter((item) => item.trim()).map((item, idx) => (
                        <div key={idx} className="preview-snippet">• {item}</div>
                      ))}
                    </div>
                  )}
                  {hasLanguages && (
                    <div>
                      <p className="preview-item-title">Languages</p>
                      <div className="preview-pill-list">
                        {resume.languages.filter((item) => item.trim()).map((item, idx) => (
                          <span key={idx} className="preview-pill">{item}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {hasInterests && (
                    <div>
                      <p className="preview-item-title">Interests</p>
                      <div className="preview-pill-list">
                        {resume.interests.filter((item) => item.trim()).map((item, idx) => (
                          <span key={idx} className="preview-pill">{item}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
