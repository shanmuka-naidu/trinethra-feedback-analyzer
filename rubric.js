// The rubric is the backbone of Trinethra's scoring. Each KPI is scored 1-5
// by the LLM based on evidence found in the feedback text. Keep descriptions
// tight — they go straight into the prompt, so verbose text burns tokens
// and dilutes the model's attention.

const KPIS = [
  {
    key: "communication",
    label: "Communication",
    description: "Clarity, responsiveness, and quality of verbal/written communication."
  },
  {
    key: "technical_skill",
    label: "Technical Skill",
    description: "Depth of domain knowledge and quality of technical output."
  },
  {
    key: "teamwork",
    label: "Teamwork & Collaboration",
    description: "Willingness to help others, share credit, and work cross-functionally."
  },
  {
    key: "ownership",
    label: "Ownership & Initiative",
    description: "Proactiveness, follow-through, and accountability for outcomes."
  },
  {
    key: "growth",
    label: "Growth Mindset",
    description: "Openness to feedback, adaptability, and visible improvement over time."
  }
];

module.exports = { KPIS };
