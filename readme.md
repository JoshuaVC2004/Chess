Can't do work in actual files rn because laptop is dead and my home pc won't let me upload to GitHub because there's too many files, so I'm putting my idea for how to do piece tracking in here in case I can't add anything else before we present

# Idea for how to track chess pieces (using objects)

I believe we can use a function similar if not identical to what I have below

function chessPiece(pieceType, xCoord, yCoord) {
    this.pieceType = pieceType;
    this.xCoord = xCoord
    this.yCoord = yCoord
}

And then calling it something like this

const blackPawn1 = new chessPiece("blackPawn", 0, 1); <- this coordinate example assumes that 0, 0 is the bottom left, idk if you'd want to do it differently (also for piece type I specified black pawn rather than just pawn because pawns can only move towards the other side so they'd need different movesets)

or this

const whiteRook1 = new chessPiece("knight", 7, 1);

So for each team we'd make 8 pawn objects (specifying the color in the pieceType), 2 rooks, 2 knights, 2 bishops, and a king and queen

And to change the coordinates of a piece when you make a move we could simply call

whiteRook1.xCoord = 5;

Or something along those lines

Checking if a piece can make the move the player wants can be done by using a function to check the pieceType of the object being moved, and then change the coordinates if it is a valid move
