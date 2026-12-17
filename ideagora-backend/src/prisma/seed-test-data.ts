import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import bcrypt from 'bcrypt';
import {
  PrismaClient,
  entity_status,
  project_feedback_category,
  project_member_role,
  project_review_decision,
  project_status,
  university_status,
  user_role,
  user_status,
  validation_status,
} from '../../generated/prisma/client.js';

const prisma = new PrismaClient();

const TEST_PASSWORD = 'Demo1234!';
const PROJECT_FILES_DIR =
  process.env.PROJECT_FILES_DIR ?? './uploads/project-files';
const PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n',
);

const UNIVERSITY_ACCREDITATION = 'IDEAGORA-TEST';
const UNIVERSITY_NAME = 'Universidad de Prueba IdeAgora';
const DOMAIN = 'ideagora.test';
const CAMPUS_NAME = 'Campus Matriz';
const FACULTY_ENGINEERING = 'Facultad de Ingeniería';
const FACULTY_DATA = 'Facultad de Ciencias de Datos';
const CAREER_SOFTWARE = 'Ingeniería de Software';
const CAREER_DATA = 'Ciencia de Datos';

const USER_EMAILS = {
  adminGlobal: 'admin.global@ideagora.test',
  adminLocal: 'admin.local@ideagora.test',
  owner: 'estudiante.demo@ideagora.test',
  collaborator: 'colaborador.demo@ideagora.test',
  reader: 'lector.demo@ideagora.test',
  director: 'director.demo@ideagora.test',
} as const;

const PROJECT_IDS = {
  publishedSoftware: '20000000-0000-4000-8000-000000000001',
  publishedData: '20000000-0000-4000-8000-000000000002',
  publishedAccessibility: '20000000-0000-4000-8000-000000000003',
  draft: '20000000-0000-4000-8000-000000000004',
  inReview: '20000000-0000-4000-8000-000000000005',
  changesRequested: '20000000-0000-4000-8000-000000000006',
  approved: '20000000-0000-4000-8000-000000000007',
  hidden: '20000000-0000-4000-8000-000000000008',
} as const;

const FILE_IDS = {
  publishedSoftwareV1: '30000000-0000-4000-8000-000000000001',
  publishedSoftwareV2: '30000000-0000-4000-8000-000000000002',
  inReview: '30000000-0000-4000-8000-000000000003',
  changesRequested: '30000000-0000-4000-8000-000000000004',
  approved: '30000000-0000-4000-8000-000000000005',
} as const;

const FILE_GROUPS = {
  publishedSoftware: '40000000-0000-4000-8000-000000000001',
  inReview: '40000000-0000-4000-8000-000000000002',
  changesRequested: '40000000-0000-4000-8000-000000000003',
  approved: '40000000-0000-4000-8000-000000000004',
} as const;

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function writeSeedFile(fileGroupId: string): Promise<string> {
  const storagePath = `${fileGroupId}.pdf`;
  await mkdir(PROJECT_FILES_DIR, { recursive: true });
  await writeFile(join(PROJECT_FILES_DIR, storagePath), PDF);
  return storagePath;
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Este seed crea cuentas de prueba y no debe ejecutarse en producción.',
    );
  }

  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 12);

  const university = await prisma.universities.upsert({
    where: { accreditation_code: UNIVERSITY_ACCREDITATION },
    update: {
      name: UNIVERSITY_NAME,
      acronym: 'UTI',
      province: 'Pichincha',
      city: 'Quito',
      website: 'https://ideagora.test',
      status: university_status.ACTIVE,
    },
    create: {
      accreditation_code: UNIVERSITY_ACCREDITATION,
      name: UNIVERSITY_NAME,
      acronym: 'UTI',
      province: 'Pichincha',
      city: 'Quito',
      website: 'https://ideagora.test',
      status: university_status.ACTIVE,
    },
  });

  const campus = await prisma.campuses.upsert({
    where: {
      university_id_name: {
        university_id: university.id,
        name: CAMPUS_NAME,
      },
    },
    update: {
      province: 'Pichincha',
      city: 'Quito',
      reference: 'Campus principal de pruebas',
      status: entity_status.ACTIVE,
    },
    create: {
      university_id: university.id,
      name: CAMPUS_NAME,
      province: 'Pichincha',
      city: 'Quito',
      reference: 'Campus principal de pruebas',
      status: entity_status.ACTIVE,
    },
  });

  await prisma.university_domains.upsert({
    where: { domain: DOMAIN },
    update: {
      university_id: university.id,
      campus_id: campus.id,
    },
    create: {
      university_id: university.id,
      campus_id: campus.id,
      domain: DOMAIN,
    },
  });

  const engineering = await prisma.faculties.findFirst({
    where: { university_id: university.id, name: FACULTY_ENGINEERING },
  });
  const engineeringFaculty = engineering
    ? await prisma.faculties.update({
        where: { id: engineering.id },
        data: {
          campus_id: campus.id,
          acronym: 'FIS',
          status: entity_status.ACTIVE,
        },
      })
    : await prisma.faculties.create({
        data: {
          university_id: university.id,
          campus_id: campus.id,
          name: FACULTY_ENGINEERING,
          acronym: 'FIS',
          status: entity_status.ACTIVE,
        },
      });

  const dataFacultyRow = await prisma.faculties.findFirst({
    where: { university_id: university.id, name: FACULTY_DATA },
  });
  const dataFaculty = dataFacultyRow
    ? await prisma.faculties.update({
        where: { id: dataFacultyRow.id },
        data: {
          campus_id: campus.id,
          acronym: 'FCD',
          status: entity_status.ACTIVE,
        },
      })
    : await prisma.faculties.create({
        data: {
          university_id: university.id,
          campus_id: campus.id,
          name: FACULTY_DATA,
          acronym: 'FCD',
          status: entity_status.ACTIVE,
        },
      });

  const softwareCareer = await prisma.careers.upsert({
    where: {
      faculty_id_code: {
        faculty_id: engineeringFaculty.id,
        code: 'SOFT',
      },
    },
    update: {
      name: CAREER_SOFTWARE,
      status: entity_status.ACTIVE,
    },
    create: {
      faculty_id: engineeringFaculty.id,
      code: 'SOFT',
      name: CAREER_SOFTWARE,
      status: entity_status.ACTIVE,
    },
  });

  const dataCareer = await prisma.careers.upsert({
    where: {
      faculty_id_code: {
        faculty_id: dataFaculty.id,
        code: 'DATA',
      },
    },
    update: {
      name: CAREER_DATA,
      status: entity_status.ACTIVE,
    },
    create: {
      faculty_id: dataFaculty.id,
      code: 'DATA',
      name: CAREER_DATA,
      status: entity_status.ACTIVE,
    },
  });

  for (const name of [
    'Desarrollo web',
    'Ciencia de datos',
    'Accesibilidad',
    'Investigación aplicada',
  ]) {
    await prisma.interest_catalog.upsert({
      where: { name },
      update: {},
      create: { name, is_default: true },
    });
  }

  async function upsertUser(input: {
    email: string;
    firstName: string;
    lastName: string;
    role: (typeof user_role)[keyof typeof user_role];
    universityId?: string | null;
    campusId?: string | null;
    facultyId?: string | null;
    careerId?: string | null;
  }) {
    const data = {
      first_name: input.firstName,
      last_name: input.lastName,
      password_hash: passwordHash,
      role: input.role,
      status: user_status.ACTIVE,
      university_id: input.universityId ?? null,
      campus_id: input.campusId ?? null,
      faculty_id: input.facultyId ?? null,
      career_id: input.careerId ?? null,
      email_verified_at: new Date(),
      failed_login_attempts: 0,
      locked_until: null,
    };
    return prisma.users.upsert({
      where: { email: input.email },
      update: data,
      create: { email: input.email, ...data },
    });
  }

  await upsertUser({
    email: USER_EMAILS.adminGlobal,
    firstName: 'Admin',
    lastName: 'Global',
    role: user_role.ADMIN_GLOBAL,
  });
  const adminLocal = await upsertUser({
    email: USER_EMAILS.adminLocal,
    firstName: 'Admin',
    lastName: 'Local',
    role: user_role.ADMIN_LOCAL,
    universityId: university.id,
    campusId: campus.id,
  });
  const owner = await upsertUser({
    email: USER_EMAILS.owner,
    firstName: 'Estudiante',
    lastName: 'Demo',
    role: user_role.STUDENT,
    universityId: university.id,
    campusId: campus.id,
    facultyId: engineeringFaculty.id,
    careerId: softwareCareer.id,
  });
  const collaborator = await upsertUser({
    email: USER_EMAILS.collaborator,
    firstName: 'Colaborador',
    lastName: 'Demo',
    role: user_role.STUDENT,
    universityId: university.id,
    campusId: campus.id,
    facultyId: engineeringFaculty.id,
    careerId: softwareCareer.id,
  });
  const reader = await upsertUser({
    email: USER_EMAILS.reader,
    firstName: 'Lector',
    lastName: 'Demo',
    role: user_role.STUDENT,
    universityId: university.id,
    campusId: campus.id,
    facultyId: dataFaculty.id,
    careerId: dataCareer.id,
  });
  const director = await upsertUser({
    email: USER_EMAILS.director,
    firstName: 'Director',
    lastName: 'Demo',
    role: user_role.DIRECTOR,
    universityId: university.id,
    campusId: campus.id,
    facultyId: engineeringFaculty.id,
    careerId: softwareCareer.id,
  });

  await prisma.director_profiles.upsert({
    where: { user_id: director.id },
    update: {
      summary:
        'Director de pruebas con experiencia en desarrollo de software e investigación aplicada.',
      specializations: ['Ingeniería de Software', 'Ciencia de Datos'],
      academic_degrees: ['Maestría en Ingeniería de Software'],
      work_experience: ['Docencia universitaria', 'Dirección de proyectos'],
      external_links: [],
      validation_status: validation_status.APPROVED,
      validated_by: adminLocal.id,
      validated_at: daysAgo(30),
      rejection_reason: null,
    },
    create: {
      user_id: director.id,
      summary:
        'Director de pruebas con experiencia en desarrollo de software e investigación aplicada.',
      specializations: ['Ingeniería de Software', 'Ciencia de Datos'],
      academic_degrees: ['Maestría en Ingeniería de Software'],
      work_experience: ['Docencia universitaria', 'Dirección de proyectos'],
      external_links: [],
      validation_status: validation_status.APPROVED,
      validated_by: adminLocal.id,
      validated_at: daysAgo(30),
    },
  });

  const projectIds = Object.values(PROJECT_IDS);
  await prisma.project_likes.deleteMany({
    where: { project_id: { in: projectIds } },
  });
  await prisma.project_favorites.deleteMany({
    where: { project_id: { in: projectIds } },
  });
  await prisma.project_feedback.deleteMany({
    where: { project_id: { in: projectIds } },
  });
  await prisma.project_reviews.deleteMany({
    where: { project_id: { in: projectIds } },
  });
  await prisma.project_files.deleteMany({
    where: { project_id: { in: projectIds } },
  });
  await prisma.project_invitations.deleteMany({
    where: { project_id: { in: projectIds } },
  });
  await prisma.project_members.deleteMany({
    where: { project_id: { in: projectIds } },
  });

  async function upsertProject(input: {
    id: string;
    ownerId: string;
    facultyId: string;
    careerId: string;
    directorId: string | null;
    title: string;
    description: string;
    keywords: string[];
    status: (typeof project_status)[keyof typeof project_status];
    submittedAt: Date | null;
    approvedAt: Date | null;
    publishedAt: Date | null;
  }) {
    const data = {
      owner_id: input.ownerId,
      university_id: university.id,
      campus_id: campus.id,
      faculty_id: input.facultyId,
      career_id: input.careerId,
      director_id: input.directorId,
      title: input.title,
      description: input.description,
      keywords: input.keywords,
      status: input.status,
      submitted_at: input.submittedAt,
      approved_at: input.approvedAt,
      published_at: input.publishedAt,
    };
    return prisma.projects.upsert({
      where: { id: input.id },
      update: data,
      create: { id: input.id, ...data },
    });
  }

  const publishedSoftware = await upsertProject({
    id: PROJECT_IDS.publishedSoftware,
    ownerId: owner.id,
    facultyId: engineeringFaculty.id,
    careerId: softwareCareer.id,
    directorId: director.id,
    title: 'Plataforma de gestión de proyectos académicos',
    description:
      'Proyecto publicado para probar el catálogo, los filtros y las interacciones de la aplicación.',
    keywords: ['Desarrollo web', 'Gestión de proyectos'],
    status: project_status.PUBLISHED,
    submittedAt: daysAgo(20),
    approvedAt: daysAgo(14),
    publishedAt: daysAgo(10),
  });

  const publishedData = await upsertProject({
    id: PROJECT_IDS.publishedData,
    ownerId: owner.id,
    facultyId: dataFaculty.id,
    careerId: dataCareer.id,
    directorId: director.id,
    title: 'Análisis de datos para la deserción estudiantil',
    description:
      'Proyecto publicado de ciencia de datos con palabras clave y alcance académico diferente.',
    keywords: ['Ciencia de datos', 'Investigación aplicada'],
    status: project_status.PUBLISHED,
    submittedAt: daysAgo(18),
    approvedAt: daysAgo(12),
    publishedAt: daysAgo(8),
  });

  const publishedAccessibility = await upsertProject({
    id: PROJECT_IDS.publishedAccessibility,
    ownerId: owner.id,
    facultyId: engineeringFaculty.id,
    careerId: softwareCareer.id,
    directorId: director.id,
    title: 'Buenas prácticas de accesibilidad web',
    description:
      'Proyecto publicado para probar búsqueda por texto, filtros y favoritos desde otra cuenta.',
    keywords: ['Accesibilidad', 'Desarrollo web'],
    status: project_status.PUBLISHED,
    submittedAt: daysAgo(16),
    approvedAt: daysAgo(11),
    publishedAt: daysAgo(6),
  });

  const draft = await upsertProject({
    id: PROJECT_IDS.draft,
    ownerId: owner.id,
    facultyId: engineeringFaculty.id,
    careerId: softwareCareer.id,
    directorId: null,
    title: 'Borrador para probar invitaciones',
    description:
      'Proyecto en borrador sin director asignado para probar invitaciones y edición.',
    keywords: ['Desarrollo web'],
    status: project_status.DRAFT,
    submittedAt: null,
    approvedAt: null,
    publishedAt: null,
  });

  const inReview = await upsertProject({
    id: PROJECT_IDS.inReview,
    ownerId: owner.id,
    facultyId: engineeringFaculty.id,
    careerId: softwareCareer.id,
    directorId: director.id,
    title: 'Proyecto en revisión con director',
    description:
      'Proyecto enviado a revisión para probar la decisión del director asignado.',
    keywords: ['Investigación aplicada'],
    status: project_status.IN_REVIEW,
    submittedAt: daysAgo(2),
    approvedAt: null,
    publishedAt: null,
  });

  const changesRequested = await upsertProject({
    id: PROJECT_IDS.changesRequested,
    ownerId: owner.id,
    facultyId: engineeringFaculty.id,
    careerId: softwareCareer.id,
    directorId: director.id,
    title: 'Proyecto con cambios solicitados',
    description:
      'Proyecto con retroalimentación y una revisión que solicita correcciones.',
    keywords: ['Desarrollo web', 'Accesibilidad'],
    status: project_status.CHANGES_REQUESTED,
    submittedAt: daysAgo(7),
    approvedAt: null,
    publishedAt: null,
  });

  const approved = await upsertProject({
    id: PROJECT_IDS.approved,
    ownerId: owner.id,
    facultyId: engineeringFaculty.id,
    careerId: softwareCareer.id,
    directorId: director.id,
    title: 'Proyecto aprobado listo para publicar',
    description:
      'Proyecto aprobado que el dueño puede publicar desde su cuenta.',
    keywords: ['Ciencia de datos'],
    status: project_status.APPROVED,
    submittedAt: daysAgo(9),
    approvedAt: daysAgo(1),
    publishedAt: null,
  });

  const hidden = await upsertProject({
    id: PROJECT_IDS.hidden,
    ownerId: owner.id,
    facultyId: engineeringFaculty.id,
    careerId: softwareCareer.id,
    directorId: director.id,
    title: 'Proyecto oculto para probar publicación',
    description:
      'Proyecto que fue publicado y luego ocultado por el dueño.',
    keywords: ['Accesibilidad'],
    status: project_status.HIDDEN,
    submittedAt: daysAgo(25),
    approvedAt: daysAgo(21),
    publishedAt: daysAgo(19),
  });

  const allProjects = [
    publishedSoftware,
    publishedData,
    publishedAccessibility,
    draft,
    inReview,
    changesRequested,
    approved,
    hidden,
  ];

  for (const project of allProjects) {
    await prisma.project_members.create({
      data: {
        project_id: project.id,
        user_id: owner.id,
        role: project_member_role.OWNER,
        joined_at: project.created_at,
      },
    });
  }

  for (const project of [
    publishedSoftware,
    publishedAccessibility,
    inReview,
    changesRequested,
    approved,
  ]) {
    await prisma.project_members.create({
      data: {
        project_id: project.id,
        user_id: collaborator.id,
        role: project_member_role.COLLABORATOR,
        joined_at: daysAgo(5),
      },
    });
  }

  await prisma.project_invitations.create({
    data: {
      project_id: draft.id,
      invited_user_id: director.id,
      invited_by: owner.id,
      role: 'DIRECTOR',
      status: 'PENDING',
      created_at: daysAgo(1),
    },
  });

  await prisma.project_invitations.create({
    data: {
      project_id: publishedSoftware.id,
      invited_user_id: reader.id,
      invited_by: owner.id,
      role: 'COLLABORATOR',
      status: 'PENDING',
      created_at: daysAgo(1),
    },
  });

  const publishedFileV1 = await writeSeedFile(FILE_GROUPS.publishedSoftware);
  await prisma.project_files.create({
    data: {
      id: FILE_IDS.publishedSoftwareV1,
      project_id: publishedSoftware.id,
      file_group_id: FILE_GROUPS.publishedSoftware,
      uploaded_by: owner.id,
      file_name: 'informe-final-v1.pdf',
      description: 'Versión inicial del informe.',
      storage_path: publishedFileV1,
      mime_type: 'application/pdf',
      extension: 'pdf',
      size_bytes: PDF.length,
      version: 1,
      is_current: false,
      created_at: daysAgo(12),
    },
  });
  await prisma.project_files.create({
    data: {
      id: FILE_IDS.publishedSoftwareV2,
      project_id: publishedSoftware.id,
      file_group_id: FILE_GROUPS.publishedSoftware,
      uploaded_by: owner.id,
      file_name: 'informe-final-v2.pdf',
      description: 'Versión vigente del informe.',
      storage_path: publishedFileV1,
      mime_type: 'application/pdf',
      extension: 'pdf',
      size_bytes: PDF.length,
      version: 2,
      is_current: true,
      created_at: daysAgo(10),
    },
  });

  for (const file of [
    {
      id: FILE_IDS.inReview,
      projectId: inReview.id,
      groupId: FILE_GROUPS.inReview,
      name: 'avance-revision.pdf',
      description: 'Avance enviado a revisión.',
      days: 2,
    },
    {
      id: FILE_IDS.changesRequested,
      projectId: changesRequested.id,
      groupId: FILE_GROUPS.changesRequested,
      name: 'informe-con-observaciones.pdf',
      description: 'Documento que requiere correcciones.',
      days: 7,
    },
    {
      id: FILE_IDS.approved,
      projectId: approved.id,
      groupId: FILE_GROUPS.approved,
      name: 'informe-aprobado.pdf',
      description: 'Documento aprobado listo para publicar.',
      days: 9,
    },
  ]) {
    const storagePath = await writeSeedFile(file.groupId);
    await prisma.project_files.create({
      data: {
        id: file.id,
        project_id: file.projectId,
        file_group_id: file.groupId,
        uploaded_by: owner.id,
        file_name: file.name,
        description: file.description,
        storage_path: storagePath,
        mime_type: 'application/pdf',
        extension: 'pdf',
        size_bytes: PDF.length,
        version: 1,
        is_current: true,
        created_at: daysAgo(file.days),
      },
    });
  }

  await prisma.project_feedback.createMany({
    data: [
      {
        project_id: changesRequested.id,
        author_id: director.id,
        category: project_feedback_category.METHODOLOGY,
        body: 'Amplía la descripción de la metodología y justifica la muestra utilizada.',
        created_at: daysAgo(6),
      },
      {
        project_id: changesRequested.id,
        author_id: collaborator.id,
        category: project_feedback_category.DOCUMENTATION,
        body: 'Agregué una nota sobre los anexos que faltan en el documento.',
        created_at: daysAgo(5),
      },
      {
        project_id: inReview.id,
        author_id: collaborator.id,
        category: project_feedback_category.CONTENT,
        body: 'El avance ya incluye los objetivos y el cronograma actualizado.',
        created_at: daysAgo(2),
      },
    ],
  });

  await prisma.project_reviews.createMany({
    data: [
      {
        project_id: changesRequested.id,
        reviewer_id: director.id,
        decision: project_review_decision.CHANGES_REQUESTED,
        comments:
          'Corrige la metodología y completa los anexos antes de volver a enviar.',
        created_at: daysAgo(6),
      },
      {
        project_id: publishedSoftware.id,
        reviewer_id: director.id,
        decision: project_review_decision.APPROVED,
        comments: 'Cumple con los criterios de revisión.',
        created_at: daysAgo(14),
      },
      {
        project_id: publishedData.id,
        reviewer_id: director.id,
        decision: project_review_decision.APPROVED,
        comments: 'Cumple con los criterios de revisión.',
        created_at: daysAgo(12),
      },
      {
        project_id: publishedAccessibility.id,
        reviewer_id: director.id,
        decision: project_review_decision.APPROVED,
        comments: 'Cumple con los criterios de revisión.',
        created_at: daysAgo(11),
      },
      {
        project_id: approved.id,
        reviewer_id: director.id,
        decision: project_review_decision.APPROVED,
        comments: 'Aprobado para publicación.',
        created_at: daysAgo(1),
      },
    ],
  });

  await prisma.project_likes.createMany({
    data: [
      {
        project_id: publishedSoftware.id,
        user_id: reader.id,
        created_at: daysAgo(4),
      },
      {
        project_id: publishedSoftware.id,
        user_id: collaborator.id,
        created_at: daysAgo(3),
      },
      {
        project_id: publishedData.id,
        user_id: reader.id,
        created_at: daysAgo(2),
      },
    ],
  });

  await prisma.project_favorites.createMany({
    data: [
      {
        project_id: publishedSoftware.id,
        user_id: reader.id,
        created_at: daysAgo(4),
      },
      {
        project_id: publishedData.id,
        user_id: collaborator.id,
        created_at: daysAgo(2),
      },
    ],
  });

  console.log('\nSeed de pruebas aplicado correctamente.\n');
  console.table([
    { rol: 'ADMIN_GLOBAL', email: USER_EMAILS.adminGlobal },
    { rol: 'ADMIN_LOCAL', email: USER_EMAILS.adminLocal },
    { rol: 'STUDENT (dueño)', email: USER_EMAILS.owner },
    { rol: 'STUDENT (colaborador)', email: USER_EMAILS.collaborator },
    { rol: 'STUDENT (lector)', email: USER_EMAILS.reader },
    { rol: 'DIRECTOR', email: USER_EMAILS.director },
  ]);
  console.log(`Contraseña para todas las cuentas: ${TEST_PASSWORD}`);
  console.log(
    `Catálogo público: ${publishedSoftware.title} | ${publishedData.title} | ${publishedAccessibility.title}`,
  );
  console.log(`Universidad de prueba: ${university.name} (${university.id})`);
  console.log(`Archivos de prueba en: ${PROJECT_FILES_DIR}`);
  console.log('\nLos datos productivos y otras cuentas no se modifican.\n');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
