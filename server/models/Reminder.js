import mongoose from 'mongoose';

const reminderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      required: [true, 'A contact is required for a reminder'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Reminder title is required'],
      trim: true,
      minlength: [2, 'Reminder title must be at least 2 characters'],
      maxlength: [160, 'Reminder title cannot exceed 160 characters'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Reminder = mongoose.model('Reminder', reminderSchema);
export default Reminder;
