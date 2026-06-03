const express = require('express');
const { body } = require('express-validator');
const multer = require('multer');
const {
  cadastrarAluno,
  listarAlunos
} = require('../controllers/alunosController');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024
  },
  fileFilter(req, file, cb) {
    const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp'];

    if (!tiposPermitidos.includes(file.mimetype)) {
      return cb(new Error('Formato de imagem invalido. Use JPG, PNG ou WEBP.'));
    }

    return cb(null, true);
  }
});

router.get('/', listarAlunos);

router.post(
  '/',
  upload.single('foto_aluno'),
  [
    body('nome_completo')
      .trim()
      .notEmpty()
      .withMessage('Nome completo e obrigatorio'),
    body('usuario_acesso')
      .trim()
      .notEmpty()
      .withMessage('Usuario de acesso e obrigatorio'),
    body('email_aluno')
      .trim()
      .notEmpty()
      .withMessage('E-mail e obrigatorio')
      .isEmail()
      .withMessage('E-mail invalido')
      .normalizeEmail(),
    body('senha')
      .notEmpty()
      .withMessage('Senha e obrigatoria')
      .isLength({ min: 6 })
      .withMessage('A senha deve ter no minimo 6 caracteres'),
    body('observacao')
      .optional({ values: 'falsy' })
      .isLength({ max: 500 })
      .withMessage('Observacao deve ter no maximo 500 caracteres')
  ],
  cadastrarAluno
);

module.exports = router;
