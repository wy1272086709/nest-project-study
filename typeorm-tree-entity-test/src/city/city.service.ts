import { Injectable } from '@nestjs/common';
import { InjectRepository, InjectEntityManager } from '@nestjs/typeorm';
import { Repository, EntityManager, TreeRepository } from 'typeorm';
import { City } from './entities/city.entity';
import { CreateCityDto } from './dto/create-city.dto';
import { UpdateCityDto } from './dto/update-city.dto';

@Injectable()
export class CityService {
  constructor(
    @InjectRepository(City)
    private cityRepository: Repository<City>,
    @InjectEntityManager()
    private entityManager: EntityManager,
  ) {}

  create(createCityDto: CreateCityDto) {
    return 'This action adds a new city';
  }

  async findAll() {
    // 使用 repository 的 create 方法创建实体（这会自动设置默认值等）
    const huanan = this.cityRepository.create({ name: '华南' });
    const savedHuanan = await this.cityRepository.save(huanan);

    // 创建子实体，直接关联已保存的父实体 - 无需再次查询！
    const yunnan = this.cityRepository.create({
      name: '云南',
      parent: savedHuanan, // 直接使用已保存的父实体
    });
    await this.cityRepository.save(yunnan);

    // const cityChild2 = new City()
    // cityChild2.name = '昆明'

    // const parent2 = await this.entityManager.findOne(City, {
    //   where: {
    //     name: '云南'
    //   }
    // });
    // if(parent){
    //   cityChild2.parent = parent2
    // }
    // await this.entityManager.save(City, cityChild2)

    const trees = await (
      this.cityRepository as TreeRepository<City>
    ).findTrees();
    // 递归处理trees, 将createDate、updateDate转换为2026-10-02 12:00:00格式
    return this.formatTreeDates(trees);
  }

  private formatDateTime(date: Date): string {
    const d = new Date(date);
    d.setMilliseconds(0); // 去掉毫秒
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  // 在 service 类中添加一个私有方法
  private formatTreeDates(nodes: City[]): any[] {
    return nodes.map((node) => {
      // 格式化当前节点的日期
      const formattedNode = {
        ...node,
        createDate: node.createDate
          ? this.formatDateTime(node.createDate)
          : null,
        updateDate: node.updateDate
          ? this.formatDateTime(node.updateDate)
          : null,
      };
      // 递归处理子节点
      if (node.children && node.children.length > 0) {
        formattedNode.children = this.formatTreeDates(node.children);
      }
      return formattedNode;
    });
  }

  findOne(id: number) {
    return `This action returns a #${id} city`;
  }

  update(id: number, _updateCityDto: UpdateCityDto) {
    return `This action updates a #${id} city`;
  }

  remove(id: number) {
    return `This action removes a #${id} city`;
  }
}
