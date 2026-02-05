import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
 creator: {
   type: mongoose.Types.ObjectId,
 },
 groupName: {
    type: String,
    default: null
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],
  messages: [{
     _id: {
        type: mongoose.Types.ObjectId,
        auto: true
     },
     text:{
        type: String,
        required: true
     },
     sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
     },
     last_Updated: {
      type: Date,
      default: Date.now
     }
  }],
  convType: {
    type: String,
    enum: ['private', 'group'],
    default: 'private'
  }
},
{timestamps: true}
)

const Conversation = mongoose.model('Conversation', conversationSchema);

export default Conversation;