# SkillBiz Setup Guide

## Requirements

- Node.js
- npm
- Git
- GitHub access

## 1. Clone the Repository

```bash
git clone git@github.com:johnprofire/skillbiz.git
cd skillbiz
2. Install Dependencies
npm install
3. Start Development
npm run dev
Vite will provide a local development address.
4. Build for Production
npm run build
5. Development Workflow
Before making changes:
git pull origin main
After completing and testing a feature:
git status
git add .
git commit -m "Describe the change"
git push origin main
Important
Never commit:
API keys
Passwords
Private SSH keys
.env files
Personal credentials
Always test the application before pushing changes.
