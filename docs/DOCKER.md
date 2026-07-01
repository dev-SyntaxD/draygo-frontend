# Docker Setup

This project includes Docker configuration for both development and production environments.

## Quick Start

### Development with Docker

```bash
docker-compose up dev
```

The application will be available at `http://localhost:3001` with hot reloading enabled.

### Production with Docker

```bash
docker-compose up app
```

The application will be available at `http://localhost:3000`.

## Building Docker Images

### Production Build

```bash
docker build -t draygo-frontend:latest .
```

### Development Build

```bash
docker build -f Dockerfile.dev -t draygo-frontend:dev .
```

## Running Docker Containers

### Production Container

```bash
docker run -p 3000:3000 draygo-frontend:latest
```

### Development Container

```bash
docker run -it -p 3000:3000 -v $(pwd):/app draygo-frontend:dev
```

## File Structure

- **Dockerfile** - Multi-stage production build with optimizations
- **Dockerfile.dev** - Development build with hot reloading
- **docker-compose.yml** - Docker Compose configuration for both dev and prod
- **.dockerignore** - Files to exclude from Docker build context

## Production Dockerfile Details

The production Dockerfile uses a multi-stage build approach:

1. **Builder Stage** - Builds the Next.js application
2. **Production Stage** - Runs only the necessary production files
3. **Non-root User** - Runs as `nextjs` user for security
4. **Health Check** - Monitors container health
5. **Dumb-init** - Proper signal handling for graceful shutdown

### Features

- Minimal image size using Alpine Linux
- Security: Non-root user execution
- Health checks for orchestration platforms
- Proper signal handling with dumb-init
- Environment variables support

## Environment Variables

### Development

```bash
NODE_ENV=development
```

### Production

```bash
NODE_ENV=production
```

Add custom environment variables by modifying `docker-compose.yml` or passing them at runtime:

```bash
docker run -e CUSTOM_VAR=value draygo-frontend:latest
```

## Networking

When using Docker Compose, services can communicate using their service names:

- `app` - Production service on port 3000
- `dev` - Development service on port 3001

## Debugging

### View logs

```bash
docker-compose logs -f app
```

### Run shell in container

```bash
docker run -it draygo-frontend:latest sh
```

### Exec into running container

```bash
docker exec -it <container-id> sh
```

## CI/CD Integration

The project includes GitHub Actions workflows that:

1. **ci.yml** - Runs on every push and pull request
   - Linting
   - Type checking
   - Build verification
   - Docker build test

2. **deploy.yml** - Runs on push to main branch
   - Full build and lint
   - Docker image build and push (requires Docker Hub secrets)
   - GitHub Release creation

## Secrets Configuration

For deployment to Docker Hub, configure these secrets in GitHub:

- `DOCKER_USERNAME` - Docker Hub username
- `DOCKER_PASSWORD` - Docker Hub access token

For Vercel deployment (optional), configure:

- `VERCEL_TOKEN` - Vercel API token
- `VERCEL_ORG_ID` - Vercel organization ID
- `VERCEL_PROJECT_ID` - Vercel project ID

## Best Practices

1. **Use .dockerignore** - Exclude unnecessary files to reduce image size
2. **Multi-stage builds** - Separate build and runtime stages
3. **Alpine Linux** - Minimal base image (5MB vs 900MB for full Node)
4. **Security** - Run as non-root user
5. **Health checks** - Enable container orchestration to monitor health
6. **Signal handling** - Use dumb-init for proper graceful shutdown

## Troubleshooting

### Container won't start

Check logs:
```bash
docker logs <container-id>
```

### Port already in use

Change the port mapping:
```bash
docker run -p 3001:3000 draygo-frontend:latest
```

### Permission denied

Ensure you have Docker daemon access:
```bash
sudo usermod -aG docker $USER
```

## Resources

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Reference](https://docs.docker.com/compose/)
- [Next.js Docker Deployment](https://nextjs.org/docs/deployment/docker)
