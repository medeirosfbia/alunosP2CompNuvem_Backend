const bcrypt = require('bcrypt');
const { validationResult } = require('express-validator');
const db = require('../db');

function detectarMimeFoto(buffer) {
  if (!buffer || buffer.length < 12) {
    return 'image/jpeg';
  }

  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'image/png';
  }

  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[buffer.length - 2] === 0xff &&
    buffer[buffer.length - 1] === 0xd9
  ) {
    return 'image/jpeg';
  }

  const assinaturaWebp = buffer.subarray(0, 4).toString('ascii');
  const formatoWebp = buffer.subarray(8, 12).toString('ascii');

  if (assinaturaWebp === 'RIFF' && formatoWebp === 'WEBP') {
    return 'image/webp';
  }

  return 'image/jpeg';
}

async function listarAlunos(req, res, next) {
  try {
    const alunos = await db.query(
      `SELECT
        id_aluno,
        nome_completo,
        usuario_acesso,
        email_aluno,
        observacao,
        data_cadastro,
        foto
      FROM aluno
      ORDER BY data_cadastro DESC`
    );

    const alunosFormatados = alunos.map((aluno) => ({
      id_aluno: aluno.id_aluno,
      nome_completo: aluno.nome_completo,
      usuario_acesso: aluno.usuario_acesso,
      email_aluno: aluno.email_aluno,
      observacao: aluno.observacao,
      data_cadastro: aluno.data_cadastro,
      foto_url: aluno.foto
        ? `data:${detectarMimeFoto(aluno.foto)};base64,${Buffer.from(aluno.foto).toString('base64')}`
        : null
    }));

    return res.status(200).json({
      success: true,
      data: alunosFormatados
    });
  } catch (error) {
    return next(error);
  }
}

async function cadastrarAluno(req, res, next) {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Erro de validacao',
        errors: errors.array().map((err) => ({
          field: err.path,
          message: err.msg
        }))
      });
    }

    const {
      nome_completo,
      usuario_acesso,
      senha,
      email_aluno,
      observacao
    } = req.body;
    const foto = req.file ? req.file.buffer : null;

    // Uma consulta para identificar duplicidade de usuario e/ou e-mail.
    const existentes = await db.query(
      `SELECT usuario_acesso, email_aluno
       FROM aluno
       WHERE usuario_acesso = ? OR email_aluno = ?
       LIMIT 1`,
      [usuario_acesso, email_aluno]
    );

    if (existentes.length > 0) {
      const registro = existentes[0];

      if (registro.usuario_acesso === usuario_acesso) {
        return res.status(409).json({
          success: false,
          message: 'Usuario ja cadastrado'
        });
      }

      if (registro.email_aluno === email_aluno) {
        return res.status(409).json({
          success: false,
          message: 'E-mail ja cadastrado'
        });
      }
    }

    const senha_hash = await bcrypt.hash(senha, 10);

    await db.query(
      `INSERT INTO aluno (
        nome_completo,
        usuario_acesso,
        senha_hash,
        email_aluno,
        observacao,
        foto
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        nome_completo,
        usuario_acesso,
        senha_hash,
        email_aluno,
        observacao || null,
        foto
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Aluno cadastrado com sucesso'
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  cadastrarAluno,
  listarAlunos
};
