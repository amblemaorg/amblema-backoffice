FROM node:18.20.8

WORKDIR /app

ENV PATH /app/node_modules/.bin:$PATH

COPY ./package.json ./

RUN npm install

COPY . /app

EXPOSE 4200 

CMD ng serve --host 0.0.0.0