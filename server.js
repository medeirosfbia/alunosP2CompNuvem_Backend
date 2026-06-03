const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const alunosRoutes = require('./routes/alunos');
const { testConnection } = require('./db');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API online'
  });
});

app.use('/api/alunos', alunosRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Rota nao encontrada'
  });
});

// Middleware global de erro para padronizar resposta JSON.
app.use((err, req, res, next) => {
  console.error('Erro interno:', err);

  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'A foto deve ter no maximo 2 MB'
    });
  }

  if (err && err.message === 'Formato de imagem invalido. Use JPG, PNG ou WEBP.') {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  if (err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'Usuario ou e-mail ja cadastrado'
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Erro interno do servidor'
  });
});

async function startServer() {
  try {
    await testConnection();

    const server = app.listen(PORT, () => {
      console.log(`Servidor rodando em http://localhost:${PORT}`);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`Falha ao iniciar servidor: porta ${PORT} ja esta em uso.`);
        console.error('Encerre o processo que esta usando a porta ou altere a variavel PORT no .env.');
        process.exit(1);
      }

      console.error('Falha ao iniciar servidor:', error.message);
      process.exit(1);
    });
  } catch (error) {
    const errorMessage = error?.sqlMessage || error?.message || 'Erro desconhecido';
    console.error('Falha ao iniciar servidor:', errorMessage);

    if (error?.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('Verifique DB_USER/DB_PASSWORD e permissao do usuario para acessar o banco a partir deste host.');
    }

    if (error?.code) {
      console.error('Codigo do erro:', error.code);
    }

    process.exit(1);
  }
}

startServer();
