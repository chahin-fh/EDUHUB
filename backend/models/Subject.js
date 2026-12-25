const mongoose = require('mongoose');
const { uniqueSlug } = require('../utils/helpers');

const SubjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  category: {
    type: String,
    trim: true,
    default: ''
  },
  slug: {
    type: String,
    unique: true,
    sparse: true
  }
}, {
  timestamps: true
});

// Generate slug before save
SubjectSchema.pre('save', async function () {
  if (this.isModified('name') && this.name) {
    this.slug = await uniqueSlug(this.constructor, this.name, this._id);
  }
});

SubjectSchema.index({ name: 'text', category: 'text' });

module.exports = mongoose.model('Subject', SubjectSchema);
