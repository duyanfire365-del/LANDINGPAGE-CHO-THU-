FROM node:24-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 fontconfig fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
ARG SITE_URL=https://nguonchothue.vn
RUN SITE_URL="$SITE_URL" node scripts/build-category-banners.mjs

USER node
CMD ["node", "server.mjs"]
