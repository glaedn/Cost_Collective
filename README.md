# Cost Collective 📊

A contribution-owned open price index. Cost Collective is a crowdsourced price transparency platform where users earn ownership by contributing data.

## Features

- **Receipt Uploads**: Contributed price data via a simple upload and manual entry interface.
- **Validation Queue**: Community-driven data validation to ensure accuracy and reliability.
- **Price Search**: A transparent, searchable index of prices across categories and locations.
- **Credit & Ownership System**: Earn credits for contributions and validations, which represent your stake in the collective dataset.
- **Expert Notes**: Contextual insights from experts on price trends and market conditions.
- **Impact Dashboard**: Track your contributions, earned credits, and ownership share.

## Tech Stack

- **Frontend**: React, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide Icons.
- **Backend**: Node.js, Express, Prisma ORM, JWT Authentication.
- **Database**: PostgreSQL.

## Getting Started

### Prerequisites

- Node.js (v18+)
- PostgreSQL

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-repo/cost-collective.git
   cd cost-collective
   ```

2. **Setup the Backend**:
   ```bash
   cd server
   npm install
   cp .env.example .env # Update DATABASE_URL and JWT_SECRET
   npm start
   ```

3. **Setup the Frontend**:
   ```bash
   cd ../client
   npm install
   npm run dev
   ```

## Development

The backend uses Prisma for database management. The `npm start` command in the `server` directory will automatically sync the database schema with your PostgreSQL instance.

## Mission

Our mission is to build a user-owned, crowdsourced price index where people collectively own the dataset they help create. By decentralizing price data, we empower consumers to make better decisions and ensure that the value of the data returns to those who provided it.
