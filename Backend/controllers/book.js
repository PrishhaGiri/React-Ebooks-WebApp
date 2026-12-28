import Book from "../models/book.js";
import {parseCatalogueQuery,parseBookId,projection,publicBook,QueryError} from "../utils/catalogue.js";

export async function listBooks(req,res){
  try{
    const {filter,sort,limit,page}=parseCatalogueQuery(req.query);
    const [rows,total]=await Promise.all([
      Book.find(filter,projection).sort(sort).skip((page-1)*limit).limit(limit).lean(),
      Book.countDocuments(filter),
    ]);
    return res.status(200).json({source:"mongodb",books:rows.map(publicBook),total,page,limit});
  }catch(error){
    if(error instanceof QueryError)return res.status(400).json({message:error.message});
    console.error("Catalogue lookup failed:",error?.name);
    return res.status(500).json({message:"Unable to load catalogue."});
  }
}

export async function getBook(req,res){
  try{
    const id=parseBookId(req.params.id);
    const book=await Book.findOne({id},projection).lean();
    if(!book)return res.status(404).json({message:"Book not found."});
    return res.status(200).json({source:"mongodb",book:publicBook(book)});
  }catch(error){
    if(error instanceof QueryError)return res.status(400).json({message:error.message});
    console.error("Book lookup failed:",error?.name);
    return res.status(500).json({message:"Unable to load book."});
  }
}
