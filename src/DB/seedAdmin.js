import bcrypt from "bcrypt";
import User from "../models/UserModel.js";

const seedAdmin = async () => {
    const name = process.env.ADMIN_NAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim();
    const password = process.env.ADMIN_PASS;

    if (!name || !email || !password) {
        throw new Error("ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASS must be set to seed the default admin.");
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
        if (existingUser.role !== "admin") {
            throw new Error("The configured admin email already belongs to a non-admin account.");
        }

        console.log("Default admin already exists.");
        return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({
        name,
        email,
        password: hashedPassword,
        role: "admin"
    });

    console.log("Default admin created.");
};

export default seedAdmin;
