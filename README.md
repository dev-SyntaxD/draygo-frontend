# Drayago Frontend

A modern Next.js frontend application for Drayago, a comprehensive logistics and freight management platform.

## Overview

This is a Next.js 15 + React 19 application that provides an interactive user interface for the Drayago platform. It features real-time load boards, rate maps, interactive visualizations, and shipping management tools.

## Tech Stack

- **Framework**: [Next.js 15.5.4](https://nextjs.org) with App Router
- **UI Framework**: [React 19.2.0](https://react.dev)
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com)
- **Visualization**: D3.js (d3-geo, topojson-client)
- **Language**: [TypeScript 5](https://www.typescriptlang.org)
- **Node**: 18.x or higher

## Getting Started

### Prerequisites

- Node.js 18.x or higher
- npm, yarn, pnpm, or bun

### Installation

1. Clone the repository:
```bash
git clone https://github.com/Dileep-sk/draygo-frontend.git
cd draygo-frontend
```

2. Install dependencies:
```bash
npm install
# or
yarn install
# or
pnpm install
```

### Development

Start the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the application.

The app will automatically reload when you edit files.

## Building for Production

```bash
npm run build
npm start
```

## Project Structure

```
src/
├── app/                  # Next.js app directory (pages and layouts)
│   ├── layout.tsx       # Root layout
│   ├── page.tsx         # Home page
│   ├── about/           # About page
│   ├── load-board/      # Load board page
│   ├── jobs-map/        # Jobs map visualization
│   ├── rate-map/        # Rate map visualization
│   ├── tools/           # Utility tools (converter, distance calc, etc.)
│   └── ...              # Other pages
├── components/          # Reusable React components
│   ├── Nav.tsx         # Navigation bar
│   ├── Footer.tsx      # Footer component
│   ├── LoadBoard.tsx   # Load board component
│   ├── NetworkMap.tsx  # Map visualizations
│   └── ...             # Other components
├── data/               # Static data and datasets
├── lib/                # Utility functions and helpers
└── globals.css         # Global styles
```

## Key Features

- **Load Board**: Real-time freight load browsing and management
- **Jobs Map**: Interactive visualization of available jobs
- **Rate Calculator**: Dynamic freight rate estimation
- **Distance Calculator**: Accurate shipping distance calculations
- **Tools Suite**: Various logistics utilities (container info, demurrage, FSC, etc.)
- **Responsive Design**: Mobile-first, fully responsive interface

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

## Environment Variables

Create a `.env.local` file in the root directory for local development:

```env
# Add your environment variables here
NEXT_PUBLIC_API_URL=http://localhost:3000
```

Environment variables prefixed with `NEXT_PUBLIC_` are exposed to the browser.

## Learning Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues, questions, or suggestions, please open an issue on GitHub.
