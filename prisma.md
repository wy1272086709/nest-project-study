# Prisma 方法大全

Prisma 模型（如 `prisma.aaa`）提供了丰富的查询和操作方法。以下是所有可用的方法：

## 查询方法（Query Methods）

### 1. 基础查询
```typescript
// 查找单条记录（可能返回 null）
prisma.aaa.findUnique({
    where: { id: 1 }
})

// 查找单条记录（不存在则报错）
prisma.aaa.findUniqueOrThrow({
    where: { id: 1 }
})

// 查找第一条匹配的记录
prisma.aaa.findFirst({
    where: { email: 'test@example.com' }
})

// 查找第一条匹配的记录（不存在则报错）
prisma.aaa.findFirstOrThrow({
    where: { email: 'test@example.com' }
})

// 查找所有匹配的记录
prisma.aaa.findMany({
    where: { name: { contains: '张' } }
})
```

### 2. 聚合查询
```typescript
// 计数
prisma.aaa.count({
    where: { email: { contains: 'example.com' } }
})

// 聚合统计
prisma.aaa.aggregate({
    _count: { _all: true },
    _sum: { age: true },
    _avg: { score: true },
    _max: { createdAt: true },
    _min: { age: true }
})

// 分组查询
prisma.aaa.groupBy({
    by: ['email'],
    _count: { _all: true },
    _sum: { age: true }
})
```

## 写入方法（Write Methods）

### 1. 创建记录
```typescript
// 创建单条记录
prisma.aaa.create({
    data: { name: '张三', email: 'zhangsan@example.com' }
})

// 批量创建记录
prisma.aaa.createMany({
    data: [
        { name: '李四', email: 'lisi@example.com' },
        { name: '王五', email: 'wangwu@example.com' }
    ]
})
```

### 2. 更新记录
```typescript
// 更新单条记录
prisma.aaa.update({
    where: { id: 1 },
    data: { name: '新的名字' }
})

// 批量更新记录
prisma.aaa.updateMany({
    where: { email: { contains: 'old.com' } },
    data: { email: 'new.com' }
})

// 根据 ID 列表更新
prisma.aaa.updateMany({
    where: { id: { in: [1, 2, 3] } },
    data: { status: 'active' }
})
```

### 3. 删除记录
```typescript
// 删除单条记录
prisma.aaa.delete({
    where: { id: 1 }
})

// 批量删除记录
prisma.aaa.deleteMany({
    where: { age: { lt: 18 } }
})

// 删除所有记录（慎用！）
prisma.aaa.deleteMany({})
```

## 关系操作

### 1. 创建关联
```typescript
// 创建新记录并关联
prisma.department.create({
    data: {
        name: '技术部',
        employees: {
            create: [
                { name: '张三', phone: '13800138000' }
            ]
        }
    }
})

// 批量创建关联
prisma.department.create({
    data: {
        name: '销售部',
        employees: {
            createMany: {
                data: [
                    { name: '李四', phone: '13900139000' },
                    { name: '王五', phone: '13700137000' }
                ]
            }
        }
    }
})
```

### 2. 连接已存在的记录
```typescript
// 连接已存在的记录
prisma.department.update({
    where: { id: 1 },
    data: {
        employees: {
            connect: [
                { id: 1 },
                { id: 2 }
            ]
        }
    }
})

// 断开连接
prisma.department.update({
    where: { id: 1 },
    data: {
        employees: {
            disconnect: [
                { id: 1 }
            ]
        }
    }
})
```

### 3. 连接或创建
```typescript
// 如果存在就连接，不存在就创建
prisma.department.update({
    where: { id: 1 },
    data: {
        employees: {
            connectOrCreate: {
                where: { email: 'test@example.com' },
                create: { name: '新员工', email: 'test@example.com' }
            }
        }
    }
})
```

### 4. 设置关系
```typescript
// 设置关系（替换现有关系）
prisma.department.update({
    where: { id: 1 },
    data: {
        employees: {
            set: [
                { id: 1 },
                { id: 2 }
            ]
        }
    }
})
```

## 原生 SQL 查询
```typescript
// 执行原生 SQL
prisma.$executeRaw`UPDATE aaa SET name = '张三' WHERE id = 1`

// 查询原生 SQL
const result = await prisma.$queryRaw`SELECT * FROM aaa WHERE id = ${1}`
```

## 事务操作
```typescript
// 事务
const result = await prisma.$transaction(async (tx) => {
    const user = await tx.aaa.create({
        data: { name: '张三' }
    })
    await tx.aaa.update({
        where: { id: user.id },
        data: { email: 'zhangsan@example.com' }
    })
    return user
})

// 并行事务
const [result1, result2] = await prisma.$transaction([
    prisma.aaa.create({ data: { name: '张三' } }),
    prisma.aaa.create({ data: { name: '李四' } })
])
```

## 删除所有数据（重置）
```typescript
// 删除所有数据
await prisma.aaa.deleteMany({})
```

## 其他实用方法
```typescript
// 检查记录是否存在
const exists = await prisma.aaa.count({ where: { id: 1 } }) > 0

// 嵌套查询
const user = await prisma.user.findUnique({
    where: { id: 1 },
    include: {
        posts: {
            where: { published: true }
        }
    }
})

// 使用游标分页
const users = await prisma.aaa.findMany({
    take: 10,
    skip: 20,
    cursor: { id: 21 }
})
```

## 注意事项
1. `findUnique` 只能用于主键或唯一约束字段
2. `updateMany` 和 `deleteMany` 不能使用 `select` 或 `include`
3. `createMany` 不能返回创建的记录，只能返回数量
4. 事务可以保证操作的原子性