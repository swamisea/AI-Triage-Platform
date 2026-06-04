"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = POST;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const usersDir = path_1.default.join(__dirname, '..', 'users');
function loadUsers() {
    try {
        const files = fs_1.default.readdirSync(usersDir).filter(f => f.endsWith('.json'));
        const users = [];
        files.forEach(file => {
            const filePath = path_1.default.join(usersDir, file);
            const content = fs_1.default.readFileSync(filePath, 'utf-8');
            users.push(JSON.parse(content));
        });
        return users;
    }
    catch (error) {
        console.error('Error loading users:', error);
        return [];
    }
}
function getPasswordForUser(user) {
    const managerPassword = process.env.MANAGER_PASSWORD;
    const specialistPassword = process.env.SPECIALIST_PASSWORD;
    if (user.title === 'Operations Manager') {
        return managerPassword || '';
    }
    return specialistPassword || '';
}
async function POST(req, res) {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }
    const users = loadUsers();
    const user = users.find(u => u.email === email);
    if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
    }
    const correctPassword = getPasswordForUser(user);
    if (password !== correctPassword) {
        return res.status(401).json({ error: 'Invalid email or password' });
    }
    return res.json({ user });
}
