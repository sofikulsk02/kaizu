import { Request, Response } from "express";
import { SuccessResponse, SuccessMsgResponse } from "../../core/ApiResponse";
import { BucketListService } from "./bucketList.service";
import {
  validateCreateBucketItem,
  validateUpdateBucketItem,
  validateAddComment,
  validateCreateBookTag,
} from "./bucketList.schema";

export class BucketListController {
  public static async list(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const items = await BucketListService.listItems(userId);
    return new SuccessResponse("Bucket list fetched successfully", items).send(res);
  }

  public static async getBookTags(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const metadata = await BucketListService.getBookTagMetadata(userId);
    return new SuccessResponse("Book tag metadata fetched successfully", metadata).send(res);
  }

  public static async createBookTag(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const { name } = validateCreateBookTag(req.body);
    const tag = await BucketListService.createCustomBookTag(userId, name);
    return new SuccessResponse("Book tag saved", tag).send(res);
  }

  public static async create(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const dto = validateCreateBucketItem(req.body);
    const item = await BucketListService.createItem(userId, dto);
    return new SuccessResponse("Item added to bucket list", item).send(res);
  }

  public static async update(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    const dto = validateUpdateBucketItem(req.body);
    const item = await BucketListService.updateItem(userId, id, dto);
    return new SuccessResponse("Bucket list item updated", item).send(res);
  }

  public static async addComment(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    const { content } = validateAddComment(req.body);
    const comment = await BucketListService.addComment(userId, id, content);
    return new SuccessResponse("Comment added", comment).send(res);
  }

  public static async deleteComment(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    const commentId = req.params.commentId as string;
    await BucketListService.deleteComment(userId, id, commentId);
    return new SuccessMsgResponse("Comment deleted").send(res);
  }

  public static async remove(req: Request, res: Response): Promise<Response> {
    const userId = req.user!.id;
    const id = req.params.id as string;
    await BucketListService.deleteItem(userId, id);
    return new SuccessMsgResponse("Item removed from bucket list").send(res);
  }
}
