FROM node:18-alpine

WORKDIR /app

# Copiar arquivos do projeto
COPY package*.json ./
COPY tsconfig.json ./
COPY wrangler.jsonc ./
COPY src ./src

# Instalar dependências
RUN npm install

# Expor a porta
EXPOSE 8787

# Comando para iniciar o servidor
CMD ["npm", "run", "start"] 