# Vibe Ledger — User Tutorial & Guide

Welcome to **Vibe Ledger**, a modern, responsive expense tracker built using React, TypeScript, and Vite. This application has been created as a **Vibe Coding** project, emphasizing rapid, intuitive design and premium visual aesthetics.

This tutorial provides everything you need to know to get started tracking your finances with Vibe Ledger.

---

## 🚀 Getting Started

### Running the App Locally

1. **Install Dependencies:**
   ```bash
   npm install
   ```
2. **Start the Development Server:**
   ```bash
   npm run dev
   ```
3. **Open the App:** Navigate to [http://localhost:5173/](http://localhost:5173/) in your web browser.

---

## 📁 Key Features & View Navigation

Vibe Ledger features 5 core view tabs accessible from the navigation sidebar or via keyboard shortcuts:

### 1. 📊 Dashboard Overview
* **Quick Stats:** Displays your total Balance, total Income, and total Expenses.
* **Transaction Feed:** View your pinned and recent transaction logs.
* **Quick Actions:** Create new transactions or quick-edit existing ones directly.

### 2. 🧾 Transaction Log
* **Detailed List:** View all logged transactions in a table.
* **Search & Filters:** Search transactions by title, filter by category or type (income/expense), and sort by Date, Title, or Amount.
* **Import CSV:** Bulk import transactions from a `.csv` file.
* **Pinning:** Pin important transactions to the top of your feeds.

### 3. 📈 Financial Analytics (Statistics)
* **Visual Breakdown:** Beautiful, dynamic charts detailing category-wise spending.
* **Trends:** Understand where your money goes with visual distribution graphs.

### 4. 🎯 Budgets & Goals
* **Monthly Budgets:** Define spending limits for specific expense categories.
* **Alert Notifications:** Get automated warnings (via toasts) when you approach (90%) or exceed (100%+) your set budget limits.
* **Savings Goals:** Create, update, and track progress toward your financial savings goals.

### 5. 📅 Pacing Calendar
* **Visual Pacing:** View a calendar layout displaying transactions on their respective dates.
* **Daily Totals:** Easily see how much was spent or earned on any specific day.

---

## ⚡ Keyboard Shortcuts

Navigate and use the application lightning fast using these global keyboard shortcuts (disabled while typing in input forms):

| Key | Action |
|---|---|
| <kbd>D</kbd> | Navigate to **Dashboard** |
| <kbd>L</kbd> | Navigate to **Transaction Log** |
| <kbd>S</kbd> | Navigate to **Statistics** |
| <kbd>B</kbd> | Navigate to **Budgets & Goals** |
| <kbd>C</kbd> | Navigate to **Calendar View** |
| <kbd>T</kbd> | Open the **Record Transaction** Modal |
| <kbd>?</kbd> | Toggle the **Shortcuts Help Cheat Sheet** |
| <kbd>Esc</kbd> | Close any active modal |

---

## 🔄 Recurring Transactions

Vibe Ledger supports automated recurring billing/income cycle tracking:
1. When creating a transaction, check the **"Set as Recurring transaction?"** option.
2. Select your repeat rate: **Daily**, **Weekly**, **Monthly**, or **Yearly**.
3. Every time the app loads, Vibe Ledger automatically checks if a billing period has passed and generates the corresponding transaction(s) for you, notifying you with a toast popup!

---

## 📥 CSV Import Format

To bulk import transactions, upload a CSV file with the following headers:
```csv
date,title,amount,type,category,note
2026-07-20,Grocery Store,45.50,expense,Groceries,Weekly grocery run
2026-07-20,Monthly Salary,3500.00,income,Salary,Primary salary
```
* **date:** `YYYY-MM-DD` format
* **type:** Must be `income` or `expense`
* **category:** Must match one of the active categories

---

> [!NOTE]
> **Vibe Coding Project**
> Vibe Ledger is a project designed and refined using agentic vibe-coding workflows. All core data is persisted locally in your browser's `localStorage` so your data never leaves your machine.
