import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Query,
  Param,
  Body,
  Res,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('search')
  async searchUsers(
    @Query('q') searchTerm: string,
    @Query('sort') sortBy: string,
  ) {
    return this.usersService.searchUsers(searchTerm, sortBy || 'name');
  }

  @Get(':email')
  async getUserByEmail(@Param('email') email: string) {
    return this.usersService.findUserByEmail(email);
  }

  @Get(':id/report')
  async generateReport(
    @Param('id') userId: string,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    try {
      const report = await this.usersService.getUserReport(userId, format || 'pdf');
      res.status(HttpStatus.OK).send(report);
    } catch (error) {
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ error: error.message });
    }
  }

  @Post(':id/export')
  async exportData(
    @Param('id') userId: string,
    @Body('outputPath') outputPath: string,
  ) {
    await this.usersService.exportUserData(userId, outputPath);
    return { success: true };
  }

  @Post('notification/preview')
  previewNotification(
    @Body('template') template: string,
    @Body('data') userData: any,
  ) {
    return {
      html: this.usersService.renderNotificationTemplate(template, userData),
    };
  }

  @Post('email/render')
  renderEmail(
    @Body('templateContent') templateContent: string,
    @Body('context') context: Record<string, any>,
  ) {
    return {
      preview: this.usersService.generateEmailPreview(templateContent, context),
    };
  }

  @Post('preferences')
  loadPreferences(@Body('data') serializedData: string) {
    return this.usersService.deserializeUserPreferences(serializedData);
  }

  @Post('config')
  loadConfiguration(@Body('config') configData: string) {
    return this.usersService.loadUserConfig(configData);
  }

  @Get('profile/external')
  async getExternalProfile(@Query('url') profileUrl: string) {
    return this.usersService.fetchExternalProfile(profileUrl);
  }

  @Post('sync')
  async syncPartnerData(
    @Body('endpoint') endpoint: string,
    @Body('payload') payload: any,
  ) {
    return this.usersService.syncWithPartnerApi(endpoint, payload);
  }

  @Post('webhook/verify')
  async verifyWebhook(
    @Body('callbackUrl') callbackUrl: string,
    @Body('token') token: string,
  ) {
    const isValid = await this.usersService.verifyWebhook(callbackUrl, token);
    return { valid: isValid };
  }

  @Get('documents/:filename')
  getDocument(@Param('filename') filename: string) {
    return this.usersService.readUserDocument(filename);
  }

  @Get('attachments')
  async downloadAttachment(@Query('path') documentPath: string, @Res() res: Response) {
    const data = await this.usersService.downloadAttachment(documentPath);
    res.send(data);
  }

  @Post(':id/avatar')
  saveAvatar(
    @Param('id') userId: string,
    @Body('filename') filename: string,
    @Body('data') data: string,
  ) {
    this.usersService.saveUserAvatar(userId, filename, Buffer.from(data, 'base64'));
    return { success: true };
  }

  @Delete(':id/files/:filename')
  async deleteFile(
    @Param('id') userId: string,
    @Param('filename') filename: string,
  ) {
    await this.usersService.deleteUserFile(userId, filename);
    return { deleted: true };
  }

  @Put(':id/status')
  async updateStatus(
    @Param('id') userId: string,
    @Body('status') status: string,
  ) {
    return this.usersService.updateUserStatus(userId, status);
  }

  @Get(':id/audit')
  async getAuditLog(
    @Param('id') userId: string,
    @Query('action') action: string,
  ) {
    return this.usersService.getAuditLog(userId, action);
  }
}
