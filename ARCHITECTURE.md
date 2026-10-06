# SkillBiz Architecture

## Overview

SkillBiz is currently a React/Vite application.

The application uses a simple component-driven structure with local browser storage for user-created work records.

## Application Structure

```text
App
│
├── Navigation
│
├── Dashboard
│
├── My Skills
│
├── Work Records
│   ├── Work record form
│   ├── Work record list
│   ├── Save record
│   └── Delete record
│
└── BusinessMain Files
src/App.jsx
The main application component.
Responsibilities:
Navigation
Page rendering
Application state
Work record management
User interactions
src/App.css
Contains the application's styling and layout.
src/main.jsx
Application entry point.
It loads the React application into the browser.
State Management
The application currently uses React useState.
Work records are stored in:
workRecords
New work records use:
newWork
The Work Records form uses:
showWorkForm
Local Storage
Work records are persisted in the browser using:
skillbiz_work_records
This allows records to remain available after refreshing the page on the same browser/device.
Current Data Flow
User
  ↓
Work Records
  ↓
Add Work Record
  ↓
React State
  ↓
Local Storage
  ↓
Work Records List
Deleting a record follows:
User
  ↓
Delete
  ↓
Confirmation
  ↓
React State
  ↓
Local Storage
Future Architecture
As SkillBiz grows, the application should move toward:
Frontend
│
├── Pages
├── Components
├── Services
├── State Management
└── API Layer
        │
        ↓
Backend API
        │
        ↓
Database
Future systems may include:
User authentication
User profiles
Skills marketplace
Customer management
Online payments
Notifications
Messaging
Business analytics
Cloud database
Admin dashboard
Development Principle
Build features incrementally.
Each major feature should:
Have a clear purpose.
Be tested locally.
Be documented when necessary.
Use clean and understandable code.
Be committed to Git.
Be pushed to GitHub after testing.
