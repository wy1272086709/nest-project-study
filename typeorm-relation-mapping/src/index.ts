import { AppDataSource } from "./data-source"
import { IdCard } from "./entity/IdCard"
import { User } from "./entity/User"

AppDataSource.initialize().then(async () => {

    const user = new User();
    user.firstName = 'guang';
    user.lastName = 'guang';
    user.age = 20;
    
    const idCard = new IdCard();
    idCard.cardName = '1111111';
    idCard.user = user;
    
    await AppDataSource.manager.save(user);
    await AppDataSource.manager.save(idCard);



    const ics2 = await AppDataSource.manager.find(IdCard, {});
    console.log(ics2);

    const ics1 = await AppDataSource.manager.find(IdCard, {
        relations: {
            user: true
        }
    });
    console.log(ics1);

    const ics = await AppDataSource.manager.getRepository(IdCard)
        .createQueryBuilder("ic")
        .leftJoinAndSelect("ic.user", "u")
        .getMany();
    console.log(ics);

    const ics3 = await AppDataSource.manager.createQueryBuilder(IdCard, "ic")
        .leftJoinAndSelect("ic.user", "u")
        .getMany();
    console.log(ics3);

    const user3 = new User();
    user3.id = 1;
    user3.firstName = 'guang1111';
    user3.lastName = 'guang1111';
    user3.age = 20;
    
    const idCard1 = new IdCard();
    idCard1.id = 1;
    idCard1.cardName = '22222';
    idCard1.user = user3;
    
    await AppDataSource.manager.save(idCard1);

    await AppDataSource.manager.delete(User, 1)
    const idCard3 = await AppDataSource.manager.findOne(IdCard, {
        where: {
            id: 1
        },
        relations: {
            user: true
        }
    })
    await AppDataSource.manager.delete(User, idCard3.user.id)
    await AppDataSource.manager.delete(IdCard, idCard3.id)

    const user4 = await AppDataSource.manager.find(User, {
        relations: {
            idCard: true
        }
    });
    console.log(user4);
}).catch(error => console.log(error))
