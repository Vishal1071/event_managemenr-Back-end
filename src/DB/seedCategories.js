import Category from "../models/CategoryModel.js";

const DEFAULT_CATEGORIES = [
    {
        name: "Wedding",
        slug: "wedding",
        image: {
            url: "https://img.freepik.com/free-photo/groom-putting-ring-bride-s-finger_1157-338.jpg",
            public_id: "",
        },
        description: "Destination weddings, ring ceremonies, sangeet nights, and receptions.",
    },
    {
        name: "Cricket",
        slug: "cricket",
        image: {
            url: "https://gujaratcricketassociation.com/wp-content/uploads/2021/01/motera-stadium.jpg",
            public_id: "",
        },
        description: "Tournaments, leagues, stadium matches, and corporate cricket cups.",
    },
    {
        name: "Corporate",
        slug: "corporate",
        image: {
            url: "https://d1jhy9q0556ci9.cloudfront.net/wp-content/uploads/2018/11/riverwind-meet-corporate-events-main-1200x675.jpg",
            public_id: "",
        },
        description: "Conferences, seminars, exhibitions, and annual corporate functions.",
    },
    {
        name: "Birthday",
        slug: "birthday",
        image: {
            url: "https://oryzae-celebrations.com/wp-content/uploads/DSC03391.jpg",
            public_id: "",
        },
        description: "Themed birthday parties, milestone celebrations, and family gatherings.",
    },
];

const seedCategories = async () => {
    let createdCount = 0;
    for (const cat of DEFAULT_CATEGORIES) {
        const existing = await Category.findOne({ slug: cat.slug });
        if (!existing) {
            await Category.create(cat);
            createdCount += 1;
        }
    }

    if (createdCount > 0) {
        console.log(`Seeded ${createdCount} default event categories.`);
    } else {
        console.log("Default event categories already exist.");
    }
};

export default seedCategories;
