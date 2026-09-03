import type { Request, Response } from 'express';

// 后端 /api/users/search 尚未实现时，可用 `npm start`（开启 mock）预览页面效果。
const mockUsers = [
  {
    userid: 'yupi',
    nickname: 'yupi',
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=yupi',
  },
  {
    userid: 'admin',
    nickname: 'admin',
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=admin',
  },
  {
    userid: 'xiaoming',
    nickname: '小明',
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=ming',
  },
  {
    userid: 'alice',
    nickname: 'Alice',
    avatarUrl: '',
  },
  {
    userid: 'zhangsan',
    nickname: '张三',
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=zhangsan',
  },
];

export default {
  'GET /api/users/search': (req: Request, res: Response) => {
    const current = Number(req.query.current ?? 1);
    const pageSize = Number(req.query.pageSize ?? 10);
    const { userid, nickname } = req.query;

    let list = mockUsers;
    if (userid !== undefined && userid !== '') {
      list = list.filter((user) => String(user.userid) === String(userid));
    }
    if (nickname) {
      list = list.filter((user) => user.nickname.includes(String(nickname)));
    }

    const start = (current - 1) * pageSize;
    res.send({
      code: '00000',
      message: '成功',
      data: {
        list: list.slice(start, start + pageSize),
        total: list.length,
      },
    });
  },
};
