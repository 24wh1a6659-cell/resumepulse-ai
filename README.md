# ResumePulse AI

> **AI-Powered Resume Analysis, ATS Readiness Scoring, Career Matching & Personalized Upskilling Platform**

ResumePulse AI is an intelligent career and resume evaluation web application built with **Google AI Studio (Gemini)**. Designed for students, entry-level applicants, and working professionals, it parses uploaded resumes (such as PDF documents) to evaluate Applicant Tracking System (ATS) compatibility, identify best-fit engineering and technical roles, generate structured multi-week upskilling roadmaps, and deliver role-specific interview preparation.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Application Workflow](#application-workflow)
- [Architecture & Tech Stack](#architecture--tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Running Locally](#running-locally)
- [Resilience & Error Handling](#resilience--error-handling)
- [Export Formats](#export-formats)
- [Security Best Practices](#security-best-practices)
- [Future Enhancements](#future-enhancements)
- [License](#license)

---

## Overview

Job seekers frequently struggle to understand why strong resumes fail automated ATS screenings or how to bridge skill gaps for target roles. **ResumePulse AI** solves this by combining structured document analysis with generative AI reasoning to provide:

1. **Quantitative Scoring:** Immediate ATS Readiness scores (`0–100`) and role alignment percentages.
2. **Actionable Career Guidance:** Clear identification of top career tracks based on experience level (e.g., *Entry-Level / Student*, *0 yrs experience*) and technical skills.
3. **Structured Learning Plans:** Concrete hour-based and week-based upskilling roadmaps tailored to missing competencies.
4. **Portable Reports:** One-click exports in **PDF**, **Markdown (`.md`)**, and **JSON** formats for offline review or portfolio integration.

---

## Key Features

### 1. Analyze Resume & ATS Readiness
- Upload resume documents (`.pdf`) for automated parsing and structural evaluation.
- Generates an **ATS Readiness Score** (e.g., `84/100`) alongside qualitative feedback highlighting formatting clarity, keyword alignment, and section strength.
- Automatically detects candidate metadata, experience tier, and years of experience.

### 2. Career Matches & Best Career Fit
- Evaluates skills, projects, and academic background against industry role profiles.
- Highlights the **Best Career Fit** (e.g., *Embedded Systems Engineer — 85%*) and **Top Role Match** with detailed match breakdowns.

### 3. Personalized Skill Roadmap
- Builds a customized **Upskilling Plan** with total estimated study hours (e.g., `80 hrs`) and a realistic timeline (e.g., `4 weeks`).
- Breaks down missing technical skills into prioritized learning milestones.

### 4. Tailored Interview Prep
- Generates targeted technical and behavioral interview questions based on the candidate's analyzed resume and highest-matching target roles.

### 5. Scan History & Multi-Format Exports
- **History Tab:** Revisit previous resume scans and compare improvements across resume iterations.
- **Export Options:** Download complete analysis overviews directly as:
  - **PDF** — Clean, shareable report for mentors or personal records.
  - **MD (Markdown)** — Formatted notes ready for Notion, GitHub, or Obsidian.
  - **JSON** — Structured raw data for programmatic integration.

---

## Application Workflow

```text
┌─────────────────────┐
│   Upload Resume     │  (PDF Document)
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Gemini AI Engine   │  (Prompt & Schema Parsing + Failover Handling)
└──────────┬──────────┘
           │
           ├──► Analysis Overview (ATS Readiness Score + Summary)
           ├──► Career Matches (Best Career Fit + Role Percentages)
           ├──► Skill Roadmap (Estimated Hours + Multi-Week Plan)
           ├──► Interview Prep (Role-Specific Questions & Guidance)
           └──► Export / History (PDF, MD, JSON Downloads)
