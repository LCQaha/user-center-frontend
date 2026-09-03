import type { Request, Response } from 'express';

export default {
  'POST /api/register': (req: Request, res: Response) => {
    const customAccount =
      typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    res.send({
      code: '00000',
      message: '成功',
      data: {
        status: 'ok',
        type: 'account',
        currentAuthority: 'user',
        username: customAccount || '100001',
      },
    });
  },
};
