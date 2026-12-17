import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { ProjectFailureReason } from '../domain/project-repository.js';

export function throwProjectFailure(reason: ProjectFailureReason): never {
  switch (reason) {
    case 'NOT_FOUND':
      throw new NotFoundException(
        'El proyecto o recurso solicitado no existe o no tienes acceso.',
      );
    case 'FORBIDDEN':
      throw new ForbiddenException(
        'No tienes permisos para realizar esta operación sobre el proyecto.',
      );
    case 'INVALID_STATE':
      throw new ConflictException(
        'El estado actual del proyecto no permite esta operación.',
      );
    case 'TITLE_CONFLICT':
      throw new ConflictException(
        'Ya existe un proyecto con ese título en la misma carrera.',
      );
    case 'MEMBER_LIMIT':
      throw new ConflictException(
        'El proyecto alcanzó el límite de 5 integrantes, incluido el dueño.',
      );
    case 'ALREADY_INVITED':
      throw new ConflictException(
        'La cuenta ya participa en el proyecto o tiene una invitación pendiente.',
      );
    case 'INVALID_INVITEE':
      throw new BadRequestException(
        'La cuenta invitada no existe, no está activa o no puede asumir ese rol.',
      );
    case 'DIRECTOR_ALREADY_ASSIGNED':
      throw new ConflictException(
        'El proyecto ya tiene un director asignado o una invitación de director pendiente.',
      );
    case 'DIRECTOR_REQUIRED':
      throw new BadRequestException(
        'Invita a un director y espera su aceptación antes de enviar el proyecto a revisión.',
      );
    case 'FILES_REQUIRED':
      throw new BadRequestException(
        'El proyecto debe tener al menos un archivo vigente para esta operación.',
      );
    case 'FILE_LIMIT':
      throw new BadRequestException(
        'El proyecto admite hasta 5 archivos vigentes; usa una nueva versión para actualizar uno existente.',
      );
    case 'FILE_VERSION_CONFLICT':
      throw new ConflictException(
        'El archivo cambió mientras se procesaba la nueva versión. Actualiza la lista e inténtalo de nuevo.',
      );
    case 'INVITATION_NOT_FOUND':
      throw new NotFoundException('La invitación no existe.');
    case 'INVITATION_NOT_PENDING':
      throw new ConflictException(
        'La invitación ya fue respondida o cancelada.',
      );
    case 'NO_ACADEMIC_SCOPE':
      throw new ForbiddenException(
        'Tu cuenta necesita una universidad activa asignada para crear proyectos.',
      );
    case 'INVALID_FACULTY':
      throw new BadRequestException(
        'La facultad seleccionada no pertenece a tu universidad o sede.',
      );
    case 'INVALID_CAREER':
      throw new BadRequestException(
        'La carrera seleccionada no pertenece a la facultad o universidad indicada.',
      );
  }
}
