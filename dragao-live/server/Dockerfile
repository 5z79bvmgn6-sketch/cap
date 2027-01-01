# À construire depuis dragao-live/ : docker build -f server/Dockerfile -t dragao-live .
FROM node:22-slim
WORKDIR /srv
COPY shared ./shared
COPY data ./data
COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci --omit=dev
COPY server ./server
WORKDIR /srv/server
RUN mkdir -p /data && chown node /data
ENV DB_PATH=/data/dragao.db NODE_ENV=production
VOLUME /data
USER node
EXPOSE 8787
CMD ["node", "src/main.ts"]
