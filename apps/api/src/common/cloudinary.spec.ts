import { parseCloudinaryUrl, sign } from './cloudinary';

describe('cloudinary', () => {
  it('signs like the example in the Cloudinary docs', () => {
    const params = {
      eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop',
      public_id: 'sample_image',
      timestamp: '1315060510',
    };
    expect(sign(params, 'abcd')).toBe('bfd09f95f331f558cbd1320e67aa8d488770583e');
  });

  it('parses CLOUDINARY_URL', () => {
    expect(parseCloudinaryUrl('cloudinary://123456:s3cr%2Bet@my-cloud')).toEqual({
      cloudName: 'my-cloud',
      apiKey: '123456',
      apiSecret: 's3cr+et',
    });
    expect(parseCloudinaryUrl('')).toBeNull();
    expect(() => parseCloudinaryUrl('https://x:y@z')).toThrow();
  });
});
