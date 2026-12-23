// Tiny 8-bit accumulator CPU. LOAD 250, ADD 10, ADC 0, HALT.
module core;
 reg clk=0, carry=0;
 reg [7:0] acc=0;
 reg [1:0] pc=0;
 reg [9:0] rom[0:3];
 wire [9:0] inst=rom[pc];
 wire [7:0] imm=inst[7:0];
 initial begin
   rom[0]={2'd0,8'd250}; rom[1]={2'd1,8'd10};
   rom[2]={2'd2,8'd0}; rom[3]={2'd3,8'd0};
   repeat(4) begin
     #1 clk=1; #1 clk=0;
     $display("%0d %0d",acc,carry);
   end
   $finish;
 end
 always @(posedge clk) begin
   case(inst[9:8])
    0: acc <= imm;
    1:
`ifdef PATCH
       {carry, acc} <= acc + imm;
`else
       acc <= acc + imm;
`endif
    2: {carry, acc} <= acc + imm + carry;
    3: pc <= pc;
   endcase
   if(pc!=3) pc <= pc+1;
 end
endmodule
