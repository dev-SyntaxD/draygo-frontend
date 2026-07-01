# CI/CD Pipeline

This project uses GitHub Actions for continuous integration and deployment.

## Workflows

### 1. CI Workflow (ci.yml)

Runs on every push and pull request to `main` and `develop` branches.

#### Jobs:

**Lint**
- Checks code quality using ESLint
- Ensures code follows project standards
- Fails if linting issues found

**Build**
- Installs dependencies
- Builds the Next.js application
- Uploads build artifacts for inspection
- Artifacts retained for 1 day

**Type Check**
- Runs TypeScript compiler in check-only mode
- Catches type errors before merge
- Ensures type safety across the codebase

**Docker Build**
- Builds Docker image without pushing
- Tests Docker configuration
- Uses GitHub Actions cache for faster builds

### 2. Deploy Workflow (deploy.yml)

Runs on push to `main` branch and manual trigger (`workflow_dispatch`).

#### Jobs:

**Deploy**
- Builds and tests the application
- Builds and optionally pushes Docker image to Docker Hub
- Creates GitHub Release automatically
- Includes hooks for Vercel deployment (commented out)

## Triggers

### CI Workflow

```yaml
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]
```

### Deploy Workflow

```yaml
on:
  push:
    branches: [main]
  workflow_dispatch:  # Manual trigger
```

## Environment Variables

### Global

- `NODE_ENV=production` - Set during builds

### Required Secrets (for Deployment)

Configure in GitHub Settings → Secrets and Variables → Actions:

**For Docker Hub Push:**
- `DOCKER_USERNAME` - Your Docker Hub username
- `DOCKER_PASSWORD` - Docker Hub access token (not password)

**For Vercel Deployment (Optional):**
- `VERCEL_TOKEN` - Vercel authentication token
- `VERCEL_ORG_ID` - Your Vercel organization ID
- `VERCEL_PROJECT_ID` - Your Vercel project ID

**For GitHub:**
- `GITHUB_TOKEN` - Automatically provided by GitHub

## Setup Instructions

### 1. Enable GitHub Actions

The workflows are automatically enabled when you push them to the repository.

### 2. Configure Docker Hub Secrets (Optional)

If you want to push Docker images to Docker Hub:

1. Create Docker Hub account at https://hub.docker.com
2. Generate access token: Account Settings → Security → New Access Token
3. Go to GitHub repo → Settings → Secrets and Variables → Actions
4. Add secrets:
   - Name: `DOCKER_USERNAME`, Value: your Docker Hub username
   - Name: `DOCKER_PASSWORD`, Value: your access token

### 3. Configure Deployment Environment (Optional)

For production deployments:

1. Go to repo → Settings → Environments
2. Create `production` environment
3. Configure protection rules and variables as needed

### 4. Configure Vercel Deployment (Optional)

If deploying to Vercel:

1. Uncomment the Vercel deployment step in `.github/workflows/deploy.yml`
2. Generate Vercel token: https://vercel.com/account/tokens
3. Add secrets to GitHub:
   - `VERCEL_TOKEN`
   - `VERCEL_ORG_ID`
   - `VERCEL_PROJECT_ID`

## Workflow Status

View workflow status in GitHub:

- **Actions tab** - See all workflow runs
- **Commit status** - Green checkmark = all checks passed
- **Pull Request checks** - Required checks before merge

## Running Workflows Manually

### Deploy Workflow

```bash
# Click "Run workflow" on the Actions tab, or use GitHub CLI:
gh workflow run deploy.yml
```

### View Logs

```bash
# Via GitHub UI:
# 1. Go to Actions tab
# 2. Click workflow run
# 3. Click job name to expand logs

# Via GitHub CLI:
gh run view <run-id> --log
```

## Caching

The CI pipeline uses GitHub Actions cache to speed up builds:

- **npm cache** - Caches npm dependencies
- **Docker BuildKit cache** - Caches Docker layers

Cache is automatically invalidated when:
- `package-lock.json` changes
- Workflow file changes
- 5 days pass (default expiration)

## Branch Protection

Recommended GitHub branch protection rules for `main`:

1. **Require status checks to pass:**
   - ✓ Lint
   - ✓ Build
   - ✓ Type Check
   - ✓ Docker Build

2. **Require pull request reviews** before merging

3. **Require branches to be up to date**

4. **Require conversations to be resolved**

## Troubleshooting

### Workflow Fails on Lint

1. Check the logs in GitHub Actions
2. Run locally: `npm run lint`
3. Fix issues and commit

### Build Fails

1. Check the build logs
2. Verify `package.json` dependencies are correct
3. Try building locally: `npm run build`
4. Check for TypeScript errors: `npx tsc --noEmit`

### Docker Build Fails

1. Check Docker build logs
2. Verify `Dockerfile` syntax
3. Test locally: `docker build .`

### Deploy Fails

1. Verify all required secrets are configured
2. Check GitHub Actions logs for specific error
3. Ensure `main` branch is protected and requires passing checks
4. Verify Docker Hub credentials are correct

### Workflow Never Runs

1. Check workflow file syntax (use online YAML validator)
2. Verify file is in `.github/workflows/` directory
3. Ensure workflow is not disabled in GitHub UI
4. Check branch filters match your current branch

## Best Practices

1. **Keep workflows simple** - One job per workflow responsibility
2. **Use caching** - Speed up repeated operations
3. **Fail fast** - Lint before build, build before deploy
4. **Atomic commits** - One logical change per commit
5. **Descriptive messages** - Clear commit messages for releases
6. **Regular updates** - Keep action versions up to date

## Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Next.js CI/CD](https://nextjs.org/docs/deployment/ci-cd)
- [Docker and GitHub Actions](https://docs.github.com/en/actions/publishing-packages/publishing-docker-images)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
