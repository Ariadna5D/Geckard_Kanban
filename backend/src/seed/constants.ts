export const DEMO_BOARD_SLUGS = [
  'demo-vetcare-portal',
  'demo-free-user-board',
  'demo-tour-geckard',
  'demo-web-corporativa',
] as const;

// Password comun para cuentas demo
export const DEMO_PASSWORD_PLAIN = 'Usuario123.';

export type DemoUserSeed = {
  email: string;
  username: string;
  role: 'user' | 'admin';
  userPlan: 'free' | 'pro' | 'team';
  bio: string;
};

export const DEMO_USERS: DemoUserSeed[] = [
  // Admin demo para permisos altos
  {
    email: 'admin@admin.com',
    username: 'adminDemo',
    role: 'admin',
    userPlan: 'team',
    bio: 'Product owner de VetCare. Prioriza el backlog y cierra los sprints.',
  },
  {
    email: 'free.demo@mail.com',
    username: 'freeDemo',
    role: 'user',
    userPlan: 'free',
    bio: 'Cuenta de ejemplo con el plan Free.',
  },
  {
    email: 'pro.demo@mail.com',
    username: 'proDemo',
    role: 'user',
    userPlan: 'pro',
    bio: 'Cuenta demo de Geckard. Explora, mueve tarjetas y prueba lo que quieras: los datos se reinician cada hora.',
  },
  {
    email: 'eva.front@demo.mail',
    username: 'evaFront',
    role: 'user',
    userPlan: 'pro',
    bio: 'Frontend. React, accesibilidad y algún que otro píxel rebelde.',
  },
  {
    email: 'leo.back@demo.mail',
    username: 'leoBack',
    role: 'user',
    userPlan: 'pro',
    bio: 'Backend. APIs, permisos y bases de datos.',
  },
  {
    email: 'noa.qa@demo.mail',
    username: 'noaQa',
    role: 'user',
    userPlan: 'free',
    bio: 'QA. Si algo puede romperse, lo encuentra.',
  },
  {
    email: 'teo.devops@demo.mail',
    username: 'teoDevops',
    role: 'user',
    userPlan: 'pro',
    bio: 'DevOps. Docker, despliegues y copias de seguridad.',
  },
];
