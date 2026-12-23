# Auro Design System Doc Site

[![Build Status](https://itsals.visualstudio.com/Auro%20Design%20System/_apis/build/status/auro-docsite/auro-docsite%20CI?branchName=master)](https://itsals.visualstudio.com/Auro%20Design%20System/_build/latest?definitionId=5591&branchName=master) 

This repo is the home for [auro.alaskaair.com](https://auro.alaskaair.com).

This project adheres to all open-source best practices. Please review the Auro [Contributing Guidelines](https://auro.alaskaair.com/getting-started/developers/contributing) for any information regarding the editing of the site. 

## Run site locally 

After cloning the repo locally, please address these simple steps; 

1. `$ npm i`
1. `$ npm run dev`

### Environmental variable

To run the GitHub data service pages, you need a GitHub token in a `/.env` file at the repo root. This file is intentionally ignored.

In your local `/.env` file add the following:

```
GH_TOKEN=[add your token]
```

The dev server (`npm run dev`) and `npm run preview` send the site's GitHub queries to GitHub with this token, so it never reaches the browser. Don't rename it with a `VITE_` prefix: Vite writes `VITE_*` values into the JavaScript bundle.

### To generate a token

Go to [Fine-grained personal access tokens](https://github.com/settings/personal-access-tokens/new) and create a token with:

1. **Repository access:** Public repositories (read-only)
1. **Permissions:** none

The site only reads public data, so the token needs no other access.

## Publish to site

The CI/CD pipeline will publish a new build of the site with each merge to `master`.

In production, `server/server.cjs` (copied into `dist/` by the build) serves the site and forwards GitHub queries from `/api/github/graphql` with the `GH_TOKEN` app setting, which the pipeline sets from the `REACT_APP_GITHUB_API_KEY` secret. To try the production server locally, run `npm run build`, then `GH_TOKEN=[your token] node dist/server.cjs`.
