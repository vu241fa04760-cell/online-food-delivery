const mongoose = require('mongoose');
require('dotenv').config();

const foods = [
  { name: 'Pizza Margherita', description: 'Classic pizza with tomato sauce, mozzarella, and basil', price: 12.99, category: 'Pizza', image: 'https://images.unsplash.com/photo-1604382355076-af4b0eb60143?auto=format&fit=crop&w=900&q=80' },
  { name: 'Burger', description: 'Juicy beef burger with lettuce, tomato, and cheese', price: 9.99, category: 'Burgers', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80' },
  { name: 'Pasta Carbonara', description: 'Creamy pasta with bacon and parmesan', price: 11.99, category: 'Pasta', image: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=900&q=80' },
  { name: 'Salad', description: 'Fresh mixed greens with cucumber, tomato, and vinaigrette', price: 7.99, category: 'Salads', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80' },
  { name: 'Chicken Biryani', description: 'Aromatic basmati rice layered with spiced chicken and herbs', price: 10.99, category: 'Rice', image: 'https://images.unsplash.com/photo-1599043513900-ed6fe01d3833?auto=format&fit=crop&w=900&q=80' },
  { name: 'Masala Dosa', description: 'Crispy dosa filled with spiced potato masala and chutney', price: 6.99, category: 'South Indian', image: 'https://images.unsplash.com/photo-1694849789325-914b71ab4075?auto=format&fit=crop&w=900&q=80' },
  { name: 'Veg Noodles', description: 'Stir-fried noodles tossed with fresh vegetables and sauces', price: 8.49, category: 'Noodles', image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80' },
  { name: 'Grilled Sandwich', description: 'Toasted sandwich packed with vegetables, cheese, and herbs', price: 5.99, category: 'Sandwiches', image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=80' },
  { name: 'French Fries', description: 'Crispy golden fries served with a tangy dip', price: 4.49, category: 'Sides', image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=900&q=80' },
  { name: 'Chocolate Cake', description: 'Rich chocolate cake with a soft, moist crumb', price: 6.49, category: 'Desserts', image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80' },
  { name: 'Paneer Tikka', description: 'Char-grilled paneer cubes marinated with yogurt and spices', price: 9.49, category: 'Starters', image: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=900&q=80' },
  { name: 'Veg Fried Rice', description: 'Wok-tossed rice with vegetables, garlic, and soy sauce', price: 8.99, category: 'Rice', image: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=900&q=80' },
  { name: 'Hyderabadi Biriyani', description: 'Fragrant dum biriyani cooked with basmati rice, spices, and tender chicken', price: 12.49, category: 'Rice', image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=900&q=80' }
];

const foodItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  category: String,
  image: String,
  available: { type: Boolean, default: true }
});

const FoodItem = mongoose.model('FoodItem', foodItemSchema);

async function seedMenu() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/foodcart');
  await Promise.all(foods.map(food =>
    FoodItem.updateOne(
      { name: food.name },
      { $set: { ...food, available: true } },
      { upsert: true }
    )
  ));
  await FoodItem.updateOne({ name: 'Garden Salad' }, { $set: { available: false } });
  console.log(`Upserted ${foods.length} menu items.`);
  await mongoose.disconnect();
}

seedMenu().catch(error => {
  console.error(error);
  process.exit(1);
});
