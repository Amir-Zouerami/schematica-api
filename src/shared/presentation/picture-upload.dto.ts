import { ApiProperty } from '@nestjs/swagger';
import { IsBase64, IsString, MaxLength } from 'class-validator';

/** A picture sent inside JSON; 5 MB of image is just under 7 MB of base64. */
export class PictureUploadDto {
	@ApiProperty({ description: 'The image, base64-encoded.' })
	@IsString()
	@IsBase64()
	@MaxLength(7_000_000)
	readonly data!: string;
}
