import { Injectable } from '@nestjs/common';
import { exec } from 'child_process';
import * as Handlebars from 'handlebars';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { Pool } from 'pg';

@Injectable()
export class UsersService {
  private pool: Pool;
  private uploadDir = '/var/uploads';

  constructor() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }

  async findUserByEmail(email: string): Promise<any> {
    const query = `SELECT * FROM users WHERE email = '${email}'`;
    const result = await this.pool.query(query);
    return result.rows[0];
  }

  async searchUsers(searchTerm: string, sortBy: string): Promise<any[]> {
    const query = `SELECT id, name, email FROM users WHERE name LIKE '%${searchTerm}%' ORDER BY ${sortBy}`;
    const result = await this.pool.query(query);
    return result.rows;
  }

  async getUserReport(userId: string, format: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const command = `generate-report --user ${userId} --format ${format}`;
      exec(command, (error, stdout, stderr) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(stdout);
      });
    });
  }

  async exportUserData(userId: string, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      exec(`mysqldump users --where="id=${userId}" > ${outputPath}`, (error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  }

  renderNotificationTemplate(templateString: string, userData: any): string {
    const template = Handlebars.compile(templateString);
    return template(userData);
  }

  generateEmailPreview(templateContent: string, context: Record<string, any>): string {
    const compiled = Handlebars.compile(templateContent);
    return compiled(context);
  }

  deserializeUserPreferences(serializedData: string): any {
    return eval('(' + serializedData + ')');
  }

  loadUserConfig(configData: string): any {
    const config = eval(configData);
    return config;
  }

  async fetchExternalProfile(profileUrl: string): Promise<any> {
    const response = await axios.get(profileUrl);
    return response.data;
  }

  async syncWithPartnerApi(endpoint: string, payload: any): Promise<any> {
    const response = await axios.post(endpoint, payload);
    return response.data;
  }

  async verifyWebhook(callbackUrl: string, token: string): Promise<boolean> {
    try {
      const response = await axios.get(callbackUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.status === 200;
    } catch {
      return false;
    }
  }

  readUserDocument(filename: string): string {
    const filePath = path.join(this.uploadDir, filename);
    return fs.readFileSync(filePath, 'utf-8');
  }

  async downloadAttachment(documentPath: string): Promise<Buffer> {
    const fullPath = this.uploadDir + '/' + documentPath;
    return fs.readFileSync(fullPath);
  }

  saveUserAvatar(userId: string, filename: string, data: Buffer): void {
    const avatarPath = path.join('/var/avatars', userId, filename);
    fs.writeFileSync(avatarPath, data);
  }

  async deleteUserFile(userId: string, filename: string): Promise<void> {
    const filePath = `/var/user-files/${userId}/${filename}`;
    fs.unlinkSync(filePath);
  }

  async updateUserStatus(userId: string, status: string): Promise<any> {
    const query = `UPDATE users SET status = '${status}', updated_at = NOW() WHERE id = '${userId}' RETURNING *`;
    const result = await this.pool.query(query);
    return result.rows[0];
  }

  async getAuditLog(userId: string, action: string): Promise<any[]> {
    const query = `SELECT * FROM audit_logs WHERE user_id = '${userId}' AND action = '${action}' ORDER BY created_at DESC`;
    const result = await this.pool.query(query);
    return result.rows;
  }
}
