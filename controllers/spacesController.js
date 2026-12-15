import * as spacesService from "../services/spacesService.js";

function authenticatedUser(req) {
  return {
    _id: req.session.userId,
    role: req.session.role
  };
}

function spaceCard(space, user) {
  return { ...space, canDelete: spacesService.isOwnerOrAdmin(space, user) };
}

function sendServiceError(res, result) {
  return res.status(result.error.status).json({
    error: result.error.message
  });
}

export async function index(req, res) {
  const spaces = await spacesService.listSpaces();
  const user = authenticatedUser(req);

  return res.status(200).render("spaces", {
    title: "Study Spaces",
    spaces: spaces.map(space => spaceCard(space, user))
  });
}

export async function show(req, res) {
  try {
    const space = await spacesService.getSpace(req.params.id);

    if (!space) {
      return res.status(404).send("Study space not found.");
    }

    return res.render("space", { space });
  } catch (error) {
    if (error.code === "INVALID_SPACE_ID") {
      return res.status(400).send("Invalid study space ID.");
    }

    throw error;
  }
}

export async function create(req, res) {
  const isHtmx = req.get("HX-Request") === "true";
  const user = authenticatedUser(req);

  const data = isHtmx
    ? {
        ...req.body,
        groupFriendly: req.body.groupFriendly === "on"
      }
    : req.body;

  try {
    const result = await spacesService.createSpace(data, user);

    if (!result.ok) {
      if (isHtmx) {
        return res.status(result.error.status)
          .set("HX-Retarget", "#form-error")
          .set("HX-Reswap", "outerHTML")
          .render("partials/form-error", {
            error: result.error.message
          });
      }

      return sendServiceError(res, result);
    }

    if (isHtmx) {
      return res.status(201).render("partials/space", {
        space: spaceCard(result.value, user)
      });
    }

    return res.status(201).json(result.value);
  } catch (error) {
    if (error.code === "INVALID_SPACE_ID") {
      return res.status(400).json({
        error: "Invalid study space ID."
      });
    }

    if (!isHtmx) throw error;

    return res.status(500)
      .set("HX-Retarget", "#form-error")
      .set("HX-Reswap", "outerHTML")
      .render("partials/form-error", {
        error: "Could not save the study space. Please try again."
      });
  }
}

export async function update(req, res) {
  try {
    const result = await spacesService.updateSpace(
      req.params.id,
      req.body,
      authenticatedUser(req)
    );

    if (!result.ok) {
      return sendServiceError(res, result);
    }

    return res.status(200).json(result.value);
  } catch (error) {
    if (error.code === "INVALID_SPACE_ID") {
      return res.status(400).json({
        error: "Invalid study space ID."
      });
    }

    throw error;
  }
}

export async function remove(req, res) {
  try {
    const result = await spacesService.deleteSpace(
      req.params.id,
      authenticatedUser(req)
    );

    if (!result.ok) {
      return sendServiceError(res, result);
    }

    return res.status(200).json({
      message: "Study space deleted successfully."
    });
  } catch (error) {
    if (error.code === "INVALID_SPACE_ID") {
      return res.status(400).json({
        error: "Invalid study space ID."
      });
    }

    throw error;
  }
}
