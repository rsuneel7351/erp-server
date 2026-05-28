import { IsEmail, IsString, MinLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'GCC School of Business' })
  @IsString()
  tenantName: string;

  @ApiProperty({ example: 'gcc-school', description: 'Unique URL-friendly slug' })
  @IsString()
  @Matches(/^[a-z0-9-]+$/, {
    message: 'Tenant slug must be lowercase alphanumeric with hyphens only' })
  

  @ApiProperty({ example: 'admin@gccschool.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Admin' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'User' })
  @IsString()
  lastName: string;

  @ApiProperty({ example: 'SecurePass@123' })
  @IsString()
  @MinLength(8)
  password: string;
}
