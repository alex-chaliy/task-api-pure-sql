import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import * as bcrypt from 'bcryptjs';

export interface User {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class UsersService {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
  ): Promise<User> {
    const existingUser = await this.findByEmail(email).catch(() => null);

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await this.databaseService.query(
      `INSERT INTO users (email, password, "firstName", "lastName")
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, password, "firstName", "lastName", "isVerified", "createdAt", "updatedAt"`,
      [email, hashedPassword, firstName, lastName],
    );

    return this.mapRowToUser(result.rows[0]);
  }

  async findByEmail(email: string): Promise<User> {
    const result = await this.databaseService.query(
      `SELECT id, email, password, "firstName", "lastName", "isVerified", "createdAt", "updatedAt"
       FROM users
       WHERE email = $1`,
      [email],
    );

    if (result.rows.length === 0) {
      throw new NotFoundException('User not found');
    }

    return this.mapRowToUser(result.rows[0]);
  }

  async findById(id: string): Promise<User> {
    const result = await this.databaseService.query(
      `SELECT id, email, password, "firstName", "lastName", "isVerified", "createdAt", "updatedAt"
       FROM users
       WHERE id = $1`,
      [id],
    );

    if (result.rows.length === 0) {
      throw new NotFoundException('User not found');
    }

    return this.mapRowToUser(result.rows[0]);
  }

  async validatePassword(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  private mapRowToUser(row: any): User {
    return {
      id: row.id,
      email: row.email,
      password: row.password,
      firstName: row.firstName,
      lastName: row.lastName,
      isVerified: row.isVerified,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
