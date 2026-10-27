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

Open [http://localhost:3021](http://localhost:3021) in your browser to see the application. The port comes from `PORT` in `.env` / `.env.local` (default 3021).

The app will automatically reload when you edit files.

## Building for Production

```bash
npm run build
npm start
```

## Docker

Build and run the application in Docker:

```bash
# Development with hot reload
docker-compose up dev

# Production
docker-compose up app
```

For detailed Docker instructions, see [docs/DOCKER.md](./docs/DOCKER.md).

### Quick Docker Commands

```bash
# Build production image
docker build -t draygo-frontend:latest .

# Run production container
docker run -p 3000:3000 draygo-frontend:latest

# Build development image
docker build -f Dockerfile.dev -t draygo-frontend:dev .
```

## CI/CD Pipeline

This project uses GitHub Actions for automated testing and deployment:

- **CI**: Runs on every push and pull request
  - Linting (ESLint)
  - Type checking (TypeScript)
  - Build verification
  - Docker image build test

- **Deploy**: Runs on push to `main` branch
  - Full build and tests
  - Docker image build and push to Docker Hub
  - Automatic GitHub Release creation

For setup and configuration details, see [docs/CI_CD.md](./docs/CI_CD.md).

### Workflow Status

Check workflow status in the [Actions](../../actions) tab.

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
# API endpoint
NEXT_PUBLIC_API_URL=http://localhost:3000

# Add your other environment variables here
```

Environment variables prefixed with `NEXT_PUBLIC_` are exposed to the browser.

**Note**: Environment files are automatically excluded from git. See `.gitignore` for details.

## Deployment

### Docker Hub

Push Docker images to Docker Hub:

1. Set up Docker Hub secrets in GitHub Actions
2. Images are automatically built and pushed on merge to `main`
3. Images tagged with commit SHA and `latest`

### Vercel (Recommended for Next.js)

```bash
npm i -g vercel
vercel
```

For CI/CD deployment to Vercel, configure secrets in GitHub and uncomment the deployment step in `.github/workflows/deploy.yml`.

### Self-Hosted

```bash
# Build Docker image
docker build -t draygo-frontend:latest .

# Run on your server
docker run -d -p 3000:3000 draygo-frontend:latest
```

See [docs/DOCKER.md](./docs/DOCKER.md) for more deployment options.

## Documentation

- [Docker Setup](./docs/DOCKER.md) - Docker configuration and usage
- [CI/CD Pipeline](./docs/CI_CD.md) - GitHub Actions workflows and deployment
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
