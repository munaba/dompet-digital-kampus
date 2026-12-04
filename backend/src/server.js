const app = require('./app');
const { port } = require('./config');

app.listen(port, () => {
  console.log(`API jalan di http://localhost:${port}/api (Swagger: /api/docs)`);
});
